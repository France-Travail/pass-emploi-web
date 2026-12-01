import {
  digestTropDeRequetes,
  ecouterTropDeRequetes,
  lireRetryAfter,
  lireTropDeRequetes,
  messageTropDeRequetes,
  signalerTropDeRequetes,
} from 'utils/tropDeRequetes'

describe('tropDeRequetes', () => {
  describe('lireRetryAfter', () => {
    it('lit le délai en secondes', () => {
      expect(lireRetryAfter(new Headers({ 'Retry-After': '42' }))).toEqual(42)
    })

    it('ignore un header absent ou illisible', () => {
      expect(lireRetryAfter(new Headers())).toBeUndefined()
      expect(lireRetryAfter(undefined)).toBeUndefined()
      expect(
        lireRetryAfter(new Headers({ 'Retry-After': 'demain' }))
      ).toBeUndefined()
    })
  })

  describe('messageTropDeRequetes', () => {
    it.each([
      [undefined, 'Trop de requêtes, réessayez dans quelques instants.'],
      [0, 'Trop de requêtes, réessayez dans quelques instants.'],
      [1, 'Trop de requêtes, réessayez dans 1 seconde.'],
      [45, 'Trop de requêtes, réessayez dans 45 secondes.'],
      [60, 'Trop de requêtes, réessayez dans 1 minute.'],
      [61, 'Trop de requêtes, réessayez dans 2 minutes.'],
    ])('délai de %s secondes : %s', (delai, message) => {
      expect(messageTropDeRequetes(delai)).toEqual(message)
    })
  })

  describe('digest', () => {
    it('retrouve le délai porté par le digest', () => {
      expect(lireTropDeRequetes({ digest: digestTropDeRequetes(30) })).toEqual({
        delaiSecondes: 30,
      })
    })

    it('reconnaît un 429 sans délai', () => {
      expect(
        lireTropDeRequetes({ digest: digestTropDeRequetes(undefined) })
      ).toEqual({ delaiSecondes: undefined })
    })

    it('ignore les autres erreurs', () => {
      expect(lireTropDeRequetes({ digest: '1234567' })).toBeUndefined()
      expect(lireTropDeRequetes(new Error('boom'))).toBeUndefined()
      expect(lireTropDeRequetes(undefined)).toBeUndefined()
    })
  })

  describe('signalement côté navigateur', () => {
    it('transmet le délai aux écouteurs', () => {
      // Given
      const callback = jest.fn()
      const arreter = ecouterTropDeRequetes(callback)

      // When
      signalerTropDeRequetes(12)
      arreter()
      signalerTropDeRequetes(13)

      // Then
      expect(callback).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledWith(12)
    })
  })
})
