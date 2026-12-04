/**
 * @jest-environment node
 */
import { ApiError, UnexpectedError } from 'utils/httpClient'
import {
  isSensitiveKey,
  mixinMergeStrategy,
  pinoSerializers,
  redactDeep,
  serializeBodyForLog,
  toEcsError,
} from 'utils/monitoring/ecsHelpers'

describe('toEcsError', () => {
  it('convertit une Error JS standard', () => {
    const error = new Error('quelque chose a planté')
    error.name = 'TypeError'
    const result = toEcsError(error)
    expect(result).toEqual({
      type: 'TypeError',
      message: 'quelque chose a planté',
      stack_trace: expect.stringContaining('TypeError'),
    })
  })

  it('convertit une ApiError (implements Error, pas extends)', () => {
    const error = new ApiError(403, "Vous n'avez pas le droit")
    const result = toEcsError(error)
    expect(result).toEqual({
      type: 'API_ERROR',
      message: "Vous n'avez pas le droit",
    })
  })

  it('convertit une UnexpectedError', () => {
    const error = new UnexpectedError('réseau coupé')
    const result = toEcsError(error)
    expect(result).toEqual({
      type: 'UNEXPECTED_ERROR',
      message: 'réseau coupé',
    })
  })

  it('gère une valeur inconnue (string)', () => {
    const result = toEcsError('erreur inattendue')
    expect(result).toEqual({
      type: 'UnknownError',
      message: 'erreur inattendue',
    })
  })

  it('gère null', () => {
    const result = toEcsError(null)
    expect(result).toEqual({ type: 'UnknownError', message: 'null' })
  })
})

describe('isSensitiveKey', () => {
  it.each([
    'access_token',
    'refresh_token',
    'client_secret',
    'password',
    'Authorization',
    'bearer',
    'api_key',
    'apikey',
    'credential',
    'AUTHORIZATION',
    'subject_token',
  ])('détecte la clé sensible : %s', (key) => {
    expect(isSensitiveKey(key)).toBe(true)
  })

  it.each(['client_id', 'code', 'key', 'grant_type', 'scope', 'user_id'])(
    'ne masque pas la clé non-sensible : %s',
    (key) => {
      expect(isSensitiveKey(key)).toBe(false)
    }
  )
})

describe('redactDeep', () => {
  it('masque les valeurs sensibles au premier niveau', () => {
    const result = redactDeep({
      client_id: 'pass-emploi-web',
      client_secret: 'super-secret',
      grant_type: 'refresh_token',
    })
    expect(result).toEqual({
      client_id: 'pass-emploi-web',
      client_secret: '[Redacted]',
      grant_type: 'refresh_token',
    })
  })

  it('masque les valeurs sensibles en profondeur', () => {
    const result = redactDeep({
      outer: {
        access_token: 'token-value',
        safe_field: 'visible',
      },
    })
    expect(result).toEqual({
      outer: {
        access_token: '[Redacted]',
        safe_field: 'visible',
      },
    })
  })

  it('gère les tableaux', () => {
    const result = redactDeep([{ password: 'secret' }, { name: 'visible' }])
    expect(result).toEqual([{ password: '[Redacted]' }, { name: 'visible' }])
  })

  it('retourne les primitives telles quelles', () => {
    expect(redactDeep('texte')).toBe('texte')
    expect(redactDeep(42)).toBe(42)
    expect(redactDeep(null)).toBeNull()
  })
})

describe('serializeBodyForLog', () => {
  it('sérialise un objet JSON en masquant les secrets', () => {
    const body = JSON.stringify({
      client_id: 'pass-emploi-web',
      client_secret: 'top-secret',
    })
    const result = serializeBodyForLog(body)
    expect(result).toContain('pass-emploi-web')
    expect(result).toContain('[Redacted]')
    expect(result).not.toContain('top-secret')
  })

  it('sérialise URLSearchParams en masquant les secrets', () => {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_secret: 'secret-value',
      refresh_token: 'token-abc',
    })
    const result = serializeBodyForLog(body)
    expect(result).toContain('refresh_token')
    expect(result).not.toContain('secret-value')
    expect(result).not.toContain('token-abc')
  })

  it('tronque les bodies dépassant 4 Ko', () => {
    const longBody = JSON.stringify({ data: 'x'.repeat(5000) })
    const result = serializeBodyForLog(longBody)
    expect(result.length).toBeLessThan(4200)
    expect(result).toContain('[truncated]')
  })

  it('retourne une chaîne vide pour null/undefined', () => {
    expect(serializeBodyForLog(null)).toBe('')
    expect(serializeBodyForLog(undefined)).toBe('')
  })
})

describe('mixinMergeStrategy', () => {
  it('fusionne en profondeur sans écraser les blocs ECS nested', () => {
    const mergeObject = {
      event: { action: 'request_completed' },
      user: { id: 'user-1' },
    }
    const mixinObject = {
      user: { structure: 'MILO' },
      'trace.id': 'abc123',
    }
    const result = mixinMergeStrategy(mergeObject, mixinObject)
    expect(result).toEqual({
      event: { action: 'request_completed' },
      user: { id: 'user-1', structure: 'MILO' },
      'trace.id': 'abc123',
    })
  })

  it('un shallow merge écraserait user — deep merge préserve user.id', () => {
    const mergeObject = { user: { id: 'user-1', type: 'CONSEILLER' } }
    const mixinObject = { user: { structure: 'MILO' } }
    const result = mixinMergeStrategy(mergeObject, mixinObject) as Record<
      string,
      any
    >
    expect(result.user.id).toBe('user-1')
    expect(result.user.structure).toBe('MILO')
  })
})

describe('resolveClientIp', () => {
  const { resolveClientIp } = require('utils/monitoring/ecsHelpers')

  describe('variable absente ou fausse', () => {
    it('retourne x-real-ip même si Forwarded est présent', () => {
      const headers = {
        forwarded: 'for=6.6.6.6',
        'x-real-ip': '86.195.150.131',
      }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(false, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('retourne l'adresse de la socket si x-real-ip est absent', () => {
      const headers = { forwarded: 'for=6.6.6.6' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(false, headers, socketAddress)).toBe('10.0.0.1')
    })
  })

  describe('variable vraie', () => {
    it('retourne la première entrée for= de Forwarded', () => {
      const headers = {
        forwarded: 'for=86.195.150.131',
        'x-real-ip': '95.111.137.7',
      }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('retourne l'IP même avec d'autres paramètres dans Forwarded', () => {
      const headers = { forwarded: 'For=86.195.150.131;proto=https' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('retourne la première entrée quand plusieurs for= sont présents', () => {
      const headers = { forwarded: 'for=1.1.1.1, for=2.2.2.2' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe('1.1.1.1')
    })

    it('extrait l'IPv6 entre crochets sans port', () => {
      const headers = { forwarded: 'for="[2001:db8::1]"' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe('2001:db8::1')
    })

    it('extrait l'IPv6 entre crochets avec port', () => {
      const headers = { forwarded: 'for="[2001:db8::1]:4711"' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe('2001:db8::1')
    })

    it('extrait l'IPv4 avec port', () => {
      const headers = { forwarded: 'for="1.2.3.4:80"' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe('1.2.3.4')
    })

    it('replie sur x-real-ip si Forwarded est absent', () => {
      const headers = { 'x-real-ip': '86.195.150.131' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('replie sur x-real-ip si for=unknown', () => {
      const headers = {
        forwarded: 'for=unknown',
        'x-real-ip': '86.195.150.131',
      }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('replie sur x-real-ip si for= contient un identifiant obfusqué', () => {
      const headers = { forwarded: 'for=_cache', 'x-real-ip': '86.195.150.131' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('replie sur x-real-ip si for= est vide', () => {
      const headers = { forwarded: 'for=', 'x-real-ip': '86.195.150.131' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('replie sur x-real-ip si for= contient une valeur invalide', () => {
      const headers = {
        forwarded: 'for=not-an-ip',
        'x-real-ip': '86.195.150.131',
      }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe(
        '86.195.150.131'
      )
    })

    it('replie sur socket si x-real-ip est aussi absent', () => {
      const headers = { forwarded: 'for=unknown' }
      const socketAddress = '10.0.0.1'
      expect(resolveClientIp(true, headers, socketAddress)).toBe('10.0.0.1')
    })
  })
})

describe('pinoSerializers', () => {
  it('sérialise req avec method, url, client_ip', () => {
    const req = {
      method: 'GET',
      url: '/jeunes',
      headers: { 'x-real-ip': '86.195.150.131' },
      remoteAddress: '10.0.0.1',
      extra: 'ignored',
    }
    expect(pinoSerializers.req(req)).toEqual({
      method: 'GET',
      url: '/jeunes',
      client_ip: '86.195.150.131',
    })
  })

  it('sérialise res avec statusCode', () => {
    const res = { statusCode: 200, extra: 'ignored' }
    expect(pinoSerializers.res(res)).toEqual({ statusCode: 200 })
  })

  it('sérialise err via toEcsError (Error JS)', () => {
    const err = new Error('boom')
    err.name = 'RangeError'
    const result = pinoSerializers.err(err)
    expect(result).toEqual({
      type: 'RangeError',
      message: 'boom',
      stack_trace: expect.stringContaining('RangeError'),
    })
  })
})
