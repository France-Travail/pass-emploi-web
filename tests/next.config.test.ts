import nextConfig from 'next.config'

describe('next.config', () => {
  it('ne révèle pas le framework dans les en-têtes de réponse', () => {
    expect(nextConfig.poweredByHeader).toBe(false)
  })
})
