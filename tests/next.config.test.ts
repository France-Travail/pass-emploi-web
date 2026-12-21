import nextConfig from 'next.config'

describe('next.config', () => {
  it('ne révèle pas le framework dans les en-têtes de réponse', () => {
    expect(nextConfig.poweredByHeader).toBe(false)
  })

  it('pose les en-têtes de sécurité sur toutes les routes', async () => {
    // When
    const regles = await nextConfig.headers!()

    // Then
    expect(regles).toEqual([
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ])
  })
})
