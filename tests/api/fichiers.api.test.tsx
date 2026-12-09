/**
 * @jest-environment node
 */

import { redirect } from 'next/navigation'

import { GET } from 'app/api/fichiers/[idFichier]/route'
import getMandatorySessionServerSide from 'utils/auth/getMandatorySessionServerSide'

jest.mock('utils/auth/getMandatorySessionServerSide', () => jest.fn())

describe('GET api/fichier/[idFichier]', () => {
  const params = { params: Promise.resolve({ idFichier: 'idFichier' }) }

  beforeEach(() => {
    ;(getMandatorySessionServerSide as jest.Mock).mockResolvedValue({
      accessToken: 'accessToken',
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('redirige vers le fichier sans mettre le token dans l’url', async () => {
    // Given
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(null, {
        status: 307,
        headers: { location: 'https://s3/fichier-presigne' },
      })
    )

    // When
    const promise = GET(new Request('https://www.perdu.com'), params)

    // Then
    await expect(promise).rejects.toEqual(
      new Error('NEXT_REDIRECT https://s3/fichier-presigne')
    )
    expect(fetchSpy).toHaveBeenCalledWith(
      'NEXT_PUBLIC_API_ENDPOINT/fichiers/idFichier',
      {
        headers: { Authorization: 'Bearer accessToken' },
        redirect: 'manual',
      }
    )
    expect(redirect).toHaveBeenCalledWith('https://s3/fichier-presigne')
  })

  it('redirige vers l’accueil quand l’api refuse le téléchargement', async () => {
    // Given
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(null, { status: 410 }))

    // When
    const promise = GET(new Request('https://www.perdu.com'), params)

    // Then
    await expect(promise).rejects.toEqual(
      new Error('NEXT_REDIRECT NEXTAUTH_URL')
    )
  })

  it('refuse un lien venant d’un autre site', async () => {
    // Given
    const fetchSpy = jest.spyOn(global, 'fetch')

    // When
    const reponse = await GET(
      new Request('https://www.perdu.com', {
        headers: { 'sec-fetch-site': 'cross-site' },
      }),
      params
    )

    // Then
    expect(reponse.status).toEqual(403)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
