import { render } from '@testing-library/react'
import { DateTime } from 'luxon'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'

import LayoutWhenConnected, { generateMetadata } from 'app/(connected)/layout'
import { desItemsBeneficiaires } from 'fixtures/beneficiaire'
import { unConseiller } from 'fixtures/conseiller'
import { unProfilFT } from 'fixtures/profil'
import {
  BeneficiaireFromListe,
  extractBeneficiaireWithActivity,
} from 'interfaces/beneficiaire'
import { Conseiller } from 'interfaces/conseiller'
import {
  structureBrsa,
  structureConseilDepartemental,
  structureFTCej,
  structureMilo,
} from 'interfaces/structure'
import { getBeneficiairesDuConseillerServerSide } from 'services/beneficiaires.service'
import { getConseillerServerSide } from 'services/conseiller.service'
import { ConseillerProvider } from 'utils/conseiller/conseillerContext'
import { ApiError, TropDeRequetesError } from 'utils/httpClient'
import { PortefeuilleProvider } from 'utils/portefeuilleContext'

jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))

jest.mock('services/conseiller.service')
jest.mock('utils/conseiller/conseillerContext', () => ({
  ConseillerProvider: jest.fn(({ children }) => <>{children}</>),
}))

jest.mock('services/beneficiaires.service')
jest.mock('utils/portefeuilleContext')

describe('LayoutWhenConnected', () => {
  let conseiller: Conseiller
  let portefeuille: BeneficiaireFromListe[]

  it('assure que l’utilisateur est connecté', async () => {
    // Given
    ;(getServerSession as jest.Mock).mockResolvedValue(null)

    // When
    const promise = LayoutWhenConnected({ children: <div /> })

    // Then
    await expect(promise).rejects.toEqual(new Error('NEXT_REDIRECT /login'))
    expect(redirect).toHaveBeenCalledWith('/login')
  })

  it('assure que l’utilisateur est un conseiller', async () => {
    // Given
    ;(getServerSession as jest.Mock).mockResolvedValue({
      user: { estConseiller: false },
    })

    // When
    const promise = LayoutWhenConnected({ children: <div /> })

    // Then
    await expect(promise).rejects.toEqual(
      new Error('NEXT_REDIRECT /api/auth/federated-logout')
    )
    expect(redirect).toHaveBeenCalledWith('/api/auth/federated-logout')
  })
  it('affiche favicon icon en tant que brsa conseiller connecté', async () => {
    ;(getServerSession as jest.Mock).mockResolvedValue({
      user: { estConseiller: true, id: 'user-id', structure: structureBrsa },
      accessToken: 'accessToken',
    })

    const metadata = await generateMetadata()

    expect(getConseillerServerSide).not.toHaveBeenCalled()
    expect(metadata).toEqual({
      title: {
        template: '%s - Espace conseiller pass emploi',
        default: 'Espace conseiller pass emploi',
      },
      icons: {
        icon: '/pass-emploi-favicon.png',
        shortcut: '/pass-emploi-favicon.png',
        apple: '/pass-emploi-favicon.png',
      },
    })
  })

  describe('quand l’utilisateur est connecté en tant que conseiller', () => {
    beforeEach(async () => {
      // Given
      ;(getServerSession as jest.Mock).mockResolvedValue({
        user: { estConseiller: true, id: 'user-id' },
        accessToken: 'accessToken',
      })

      conseiller = unConseiller()
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(conseiller)

      portefeuille = desItemsBeneficiaires()
      ;(getBeneficiairesDuConseillerServerSide as jest.Mock).mockResolvedValue(
        portefeuille
      )

      // When
      render(await LayoutWhenConnected({ children: <div /> }))
    })

    it('alimente le contexte avec le conseiller connecté', async () => {
      // Then
      expect(getConseillerServerSide).toHaveBeenCalledWith(
        { id: 'user-id', estConseiller: true },
        'accessToken'
      )
      expect(ConseillerProvider).toHaveBeenCalledWith(
        expect.objectContaining({ conseiller }),
        undefined
      )
    })

    it('alimente le contexte avec le portefeuille du conseiller', async () => {
      // Then
      expect(getBeneficiairesDuConseillerServerSide).toHaveBeenCalledWith(
        'user-id',
        'accessToken'
      )
      expect(PortefeuilleProvider).toHaveBeenCalledWith(
        expect.objectContaining({
          portefeuille: [portefeuille[2], portefeuille[0], portefeuille[1]].map(
            extractBeneficiaireWithActivity
          ),
        }),
        undefined
      )
    })
  })

  describe('quand le chargement du conseiller est refusé temporairement', () => {
    beforeEach(() => {
      // Given
      ;(getServerSession as jest.Mock).mockResolvedValue({
        user: { estConseiller: true, id: 'user-id' },
        accessToken: 'accessToken',
      })
      conseiller = unConseiller()
      portefeuille = desItemsBeneficiaires()
      ;(getBeneficiairesDuConseillerServerSide as jest.Mock).mockResolvedValue(
        portefeuille
      )
    })

    it('garde le conseiller déjà affiché au rafraîchissement', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(conseiller)
      const { rerender } = render(
        await LayoutWhenConnected({ children: <div /> })
      )
      ;(getConseillerServerSide as jest.Mock).mockRejectedValue(
        new TropDeRequetesError(30)
      )
      ;(ConseillerProvider as jest.Mock).mockClear()

      // When
      rerender(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(ConseillerProvider).toHaveBeenCalledWith(
        expect.objectContaining({ conseiller }),
        undefined
      )
    })

    it('transmet le refus à la page d’erreur au premier affichage', async () => {
      // Given
      jest.spyOn(console, 'error').mockImplementation(() => {})
      ;(getConseillerServerSide as jest.Mock).mockRejectedValue(
        new TropDeRequetesError(30)
      )
      const layout = await LayoutWhenConnected({ children: <div /> })

      // When - Then
      expect(() => render(layout)).toThrow(TropDeRequetesError)
    })

    it('laisse remonter un refus définitif', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockRejectedValue(
        new ApiError(404, 'Conseiller introuvable')
      )

      // When
      const promise = LayoutWhenConnected({ children: <div /> })

      // Then
      await expect(promise).rejects.toEqual(
        new ApiError(404, 'Conseiller introuvable')
      )
    })
  })

  describe('quand le conseiller France Travail doit confirmer son agence', () => {
    beforeEach(() => {
      // Given
      ;(getServerSession as jest.Mock).mockResolvedValue({
        user: { estConseiller: true, id: 'user-id' },
        accessToken: 'accessToken',
      })
      ;(getBeneficiairesDuConseillerServerSide as jest.Mock).mockResolvedValue(
        []
      )
    })

    it('renvoie vers l’accueil pour confirmer l’agence', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({ structure: structureFTCej, agence: undefined })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      const promise = LayoutWhenConnected({ children: <div /> })

      // Then
      await expect(promise).rejects.toEqual(
        new Error('NEXT_REDIRECT /?redirectUrl=%2Fmes-jeunes')
      )
    })

    it('laisse afficher l’accueil', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({ structure: structureFTCej, agence: undefined })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })

    it('n’impacte pas un conseiller Mission Locale sans Mission Locale', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({ structure: structureMilo, structureMilo: undefined })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })

    it('n’impacte pas un conseiller Conseil départemental sans agence', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({
          structure: structureConseilDepartemental,
          agence: undefined,
        })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })

    it('laisse passer un conseiller France Travail confirmé il y a moins de 6 mois', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({
          structure: structureFTCej,
          agence: { id: 'id-agence', nom: 'Agence du référentiel' },
          dateMajAgence: DateTime.now().minus({ months: 5 }),
          dateMajDispositif: DateTime.now().minus({ months: 5 }),
        })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })
  })

  describe('quand le conseiller France Travail doit confirmer son dispositif', () => {
    const conseillerFTAJour: Partial<Conseiller> = {
      structure: structureFTCej,
      agence: { id: 'id-agence', nom: 'Agence du référentiel' },
      dateMajAgence: DateTime.now().minus({ months: 1 }),
    }

    beforeEach(() => {
      // Given
      ;(getServerSession as jest.Mock).mockResolvedValue({
        user: { estConseiller: true, id: 'user-id' },
        accessToken: 'accessToken',
      })
      ;(getBeneficiairesDuConseillerServerSide as jest.Mock).mockResolvedValue(
        []
      )
    })

    it('renvoie vers l’accueil quand le dispositif n’a jamais été confirmé', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller(conseillerFTAJour)
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      const promise = LayoutWhenConnected({ children: <div /> })

      // Then
      await expect(promise).rejects.toEqual(
        new Error('NEXT_REDIRECT /?redirectUrl=%2Fmes-jeunes')
      )
    })

    it('renvoie vers l’accueil quand le dispositif a été confirmé il y a plus d’un an', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({
          ...conseillerFTAJour,
          dateMajDispositif: DateTime.now().minus({ years: 1, days: 1 }),
        })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      const promise = LayoutWhenConnected({ children: <div /> })

      // Then
      await expect(promise).rejects.toEqual(
        new Error('NEXT_REDIRECT /?redirectUrl=%2Fmes-jeunes')
      )
    })

    it('laisse afficher l’accueil', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller(conseillerFTAJour)
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })

    it('laisse passer un conseiller France Travail confirmé il y a moins d’un an', async () => {
      // Given
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({
          ...conseillerFTAJour,
          dateMajDispositif: DateTime.now().minus({ months: 11 }),
        })
      )
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/mes-jeunes' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })
  })

  describe('quand le conseiller France Travail n’a pas choisi son dispositif', () => {
    beforeEach(() => {
      // Given
      ;(getServerSession as jest.Mock).mockResolvedValue({
        user: { estConseiller: true, id: 'user-id' },
        accessToken: 'accessToken',
      })
      ;(getConseillerServerSide as jest.Mock).mockResolvedValue(
        unConseiller({ structure: structureFTCej, profil: unProfilFT(null) })
      )
      ;(getBeneficiairesDuConseillerServerSide as jest.Mock).mockResolvedValue(
        []
      )
    })

    it('renvoie vers l’accueil pour choisir le dispositif', async () => {
      // Given
      ;(headers as jest.Mock).mockResolvedValue({
        get: () => '/mes-jeunes',
      })

      // When
      const promise = LayoutWhenConnected({ children: <div /> })

      // Then
      await expect(promise).rejects.toEqual(
        new Error('NEXT_REDIRECT /?redirectUrl=%2Fmes-jeunes')
      )
    })

    it('laisse afficher l’accueil', async () => {
      // Given
      ;(headers as jest.Mock).mockResolvedValue({ get: () => '/' })

      // When
      render(await LayoutWhenConnected({ children: <div /> }))

      // Then
      expect(redirect).not.toHaveBeenCalled()
    })
  })
})
