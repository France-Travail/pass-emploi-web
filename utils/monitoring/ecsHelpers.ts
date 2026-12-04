import { isIP } from 'net'

// Pas d'import depuis utils/httpClient — on utilise du duck typing pour éviter
// la dépendance circulaire (httpClient.ts importera ecsHelpers.ts dans la PR 2).

// ── Types ────────────────────────────────────────────────────────────────────

export interface EcsError {
  type: string
  message: string
  stack_trace?: string
}

// ── toEcsError ───────────────────────────────────────────────────────────────

export function toEcsError(e: unknown): EcsError {
  if (e instanceof Error) {
    return {
      type: e.name || 'Error',
      message: e.message,
      stack_trace: e.stack,
    }
  }
  if (isErrorLike(e)) {
    const err = e as { name?: string; message: string }
    return {
      type: err.name || 'Error',
      message: err.message,
    }
  }
  return {
    type: 'UnknownError',
    message: String(e),
  }
}

function isErrorLike(e: unknown): boolean {
  return typeof e === 'object' && e !== null && 'message' in e
}

// ── Redaction ────────────────────────────────────────────────────────────────

const SENSITIVE_KEY_FRAGMENTS = [
  'token',
  'secret',
  'password',
  'authorization',
  'bearer',
  'api_key',
  'apikey',
  'credential',
]
// Exclus volontairement : 'code' (code OAuth), 'key' (clés de config)

export function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase()
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) => lower.includes(fragment))
}

export function redactDeep(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) return obj
  if (Array.isArray(obj)) return obj.map(redactDeep)

  return Object.fromEntries(
    Object.entries(obj as Record<string, unknown>).map(([key, value]) => [
      key,
      isSensitiveKey(key) ? '[Redacted]' : redactDeep(value),
    ])
  )
}

// ── serializeBodyForLog ──────────────────────────────────────────────────────

const MAX_BODY_CHARS = 4096

export function serializeBodyForLog(body: unknown): string {
  if (body === null || body === undefined) return ''

  try {
    let str: string

    if (body instanceof URLSearchParams) {
      const obj = Object.fromEntries(body.entries())
      str = JSON.stringify(redactDeep(obj))
    } else if (typeof body === 'string') {
      try {
        const parsed = JSON.parse(body)
        str = JSON.stringify(redactDeep(parsed))
      } catch {
        // Non-JSON string (e.g. raw form-urlencoded text): logged as-is without redaction.
        // In practice, form-encoded bodies are passed as URLSearchParams (handled above).
        str = body
      }
    } else if (typeof body === 'object') {
      str = JSON.stringify(redactDeep(body))
    } else {
      str = String(body)
    }

    return truncate(str, MAX_BODY_CHARS)
  } catch {
    return '[binary]'
  }
}

function truncate(s: string, maxChars: number): string {
  if (s.length <= maxChars) return s
  return s.slice(0, maxChars) + '...[truncated]'
}

// ── mixinMergeStrategy ───────────────────────────────────────────────────────
// Obligatoire : sans deep merge, pino fait un shallow merge qui écrase les
// blocs ECS nested (ex : { user: { id } } + { user: { structure } } → perd id)

export function mixinMergeStrategy(
  mergeObject: object,
  mixinObject: object
): object {
  return deepMerge(
    mergeObject as Record<string, unknown>,
    mixinObject as Record<string, unknown>
  )
}

function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...target }
  for (const [key, value] of Object.entries(source)) {
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      typeof result[key] === 'object' &&
      result[key] !== null &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(
        result[key] as Record<string, unknown>,
        value as Record<string, unknown>
      )
    } else {
      result[key] = value
    }
  }
  return result
}

// ── resolveClientIp ──────────────────────────────────────────────────────────

function readIpClientDepuisForwarded(): boolean {
  const value = process.env.IP_CLIENT_DEPUIS_FORWARDED
  return value === 'true'
}

export function resolveClientIp(
  useForwarded: boolean,
  headers: Record<string, string | string[] | undefined>,
  socketAddress: string
): string {
  if (!useForwarded) {
    return (headers['x-real-ip'] as string) || socketAddress
  }

  const forwarded = headers['forwarded'] as string | undefined
  if (forwarded) {
    const ip = extractFirstForwardedFor(forwarded)
    if (ip && isIP(ip)) {
      return ip
    }
  }

  return (headers['x-real-ip'] as string) || socketAddress
}

function extractFirstForwardedFor(forwarded: string): string | null {
  const entries = forwarded.split(',')
  if (entries.length === 0) return null

  const firstEntry = entries[0].trim()
  const params = firstEntry.split(';')

  for (const param of params) {
    const trimmed = param.trim()
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue

    const name = trimmed.slice(0, eqIndex).trim().toLowerCase()
    if (name !== 'for') continue

    let value = trimmed.slice(eqIndex + 1).trim()
    if (!value) return null

    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1)
    }

    if (value === 'unknown' || value.startsWith('_')) {
      return null
    }

    if (value.startsWith('[') && value.includes(']')) {
      const closeIndex = value.indexOf(']')
      return value.slice(1, closeIndex)
    }

    const colonIndex = value.lastIndexOf(':')
    if (colonIndex !== -1 && !value.includes('[')) {
      const beforeColon = value.slice(0, colonIndex)
      if (beforeColon.split('.').length === 4) {
        return beforeColon
      }
    }

    return value
  }

  return null
}

// ── pinoSerializers ──────────────────────────────────────────────────────────

export const pinoSerializers = {
  req(req: any) {
    const useForwarded = readIpClientDepuisForwarded()
    const headers = req.headers || {}
    const socketAddress = req.remoteAddress || ''

    return {
      method: req.method,
      url: req.url,
      client_ip: resolveClientIp(useForwarded, headers, socketAddress),
    }
  },

  res(res: any) {
    return { statusCode: res.statusCode }
  },

  err(err: any) {
    return toEcsError(err)
  },
}
