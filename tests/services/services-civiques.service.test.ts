import { apiGet } from 'clients/api.client'
import {
  listeBaseServicesCiviques,
  listeServicesCiviquesJson,
  unServiceCiviqueJson,
} from 'fixtures/offre'
import { uneCommune } from 'fixtures/referentiel'
import { CategorieEngagement, TypeMissionEngagement } from 'interfaces/offre'
import {
  getServiceCiviqueServerSide,
  searchServicesCiviques,
} from 'services/services-civiques.service'
import { ApiError } from 'utils/httpClient'

jest.mock('clients/api.client')

describe('ServicesCiviqueApiService', () => {
  describe('.getServiceCiviqueServerSide', () => {
    it('renvoie le service civique si il est trouvé en base', async () => {
      // Given
      ;(apiGet as jest.Mock).mockResolvedValue({
        content: unServiceCiviqueJson(),
      })

      // When
      const actual = await getServiceCiviqueServerSide(
        'ID_SERVICE_CIVIQUE',
        'accessToken'
      )

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement/ID_SERVICE_CIVIQUE',
        'accessToken'
      )
      expect(actual).toStrictEqual({
        dateDeDebut: '2022-11-01T00:00:00.000Z',
        domaine: 'education',
        id: 'ID_SERVICE_CIVIQUE',
        organisation: "Ligue de l'enseignement fédération de Paris",
        titre:
          'Participer aux dispositifs éducatifs au sein de la Cité éducative des portes du 20ème',
        type: 'SERVICE_CIVIQUE',
        ville: 'Paris',
      })
    })

    it('lit les informations du bénévolat et du volontariat', async () => {
      // Given
      ;(apiGet as jest.Mock).mockResolvedValue({
        content: {
          ...unServiceCiviqueJson(),
          typeMission: 'benevolat',
          aDistance: false,
          rythme: '1 jour',
          nombrePlaces: 2,
          prerequis: [],
          publicsAides: ['children'],
          ouvertAuxMineurs: true,
          indemnisation: { montant: 60, unite: 'day' },
        },
      })

      // When
      const actual = await getServiceCiviqueServerSide(
        'ID_SERVICE_CIVIQUE',
        'accessToken'
      )

      // Then
      expect(actual).toMatchObject({
        typeMission: TypeMissionEngagement.BENEVOLAT,
        rythme: '1 jour',
        nombrePlaces: 2,
        publicsAides: ['children'],
        ouvertAuxMineurs: true,
        indemnisation: { montant: 60, unite: 'day' },
      })
      expect(actual).not.toHaveProperty('aDistance')
      expect(actual).not.toHaveProperty('prerequis')
    })

    it('renvoie undefined si l’offre d’emploi n’est pas trouvée en base', async () => {
      // Given
      ;(apiGet as jest.Mock).mockRejectedValue(
        new ApiError(404, 'service civique non trouvé')
      )

      // When
      const actual = await getServiceCiviqueServerSide(
        'ID_SERVICE_CIVIQUE',
        'accessToken'
      )

      // Then
      expect(actual).toStrictEqual(undefined)
    })
  })

  describe('.searchServicesCiviques', () => {
    beforeEach(() => {
      // Given
      ;(apiGet as jest.Mock).mockResolvedValue({
        content: {
          pagination: { total: 35 },
          results: listeServicesCiviquesJson(),
        },
      })
    })

    it('renvoie une liste paginée d’offres d’emploi', async () => {
      // When
      const actual = await searchServicesCiviques({}, 3)

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=service_civique&page=3&limit=10',
        'accessToken'
      )
      expect(actual).toEqual({
        metadonnees: {
          nombrePages: 4,
          nombreTotal: 35,
        },
        offres: listeBaseServicesCiviques(),
      })
    })

    it('parse les coordonnées', async () => {
      // When
      await searchServicesCiviques({ commune: uneCommune() }, 3)

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=service_civique&page=3&limit=10&lon=2.323026&lat=48.830108',
        'accessToken'
      )
    })

    it('parse le domaine', async () => {
      // When
      await searchServicesCiviques({ domaine: 'code-domaine' }, 3)

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=service_civique&page=3&limit=10&domaine=code-domaine',
        'accessToken'
      )
    })

    it('parse la date de début', async () => {
      // When
      await searchServicesCiviques({ dateDebut: '2022-11-01' }, 3)

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=service_civique&page=3&limit=10&dateDeDebutMinimum=2022-11-01T00%3A00%3A00.000%2B01%3A00',
        'accessToken'
      )
    })

    it('cherche le bénévolat avec les filtres des maquettes', async () => {
      // When
      await searchServicesCiviques(
        {
          categorie: CategorieEngagement.BENEVOLAT,
          activite: 'Lutte contre l’isolement',
          domaines: ['education', 'sport'],
          aDistance: true,
          ouvertAuxMineurs: true,
          accessiblePMR: true,
        },
        1
      )

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=benevolat&page=1&limit=10&domaine=education&domaine=sport&activite=Lutte+contre+l%27isolement&aDistance=true&ouvertAuxMineurs=true&accessiblePMR=true',
        'accessToken'
      )
    })

    it('cherche les deux types de volontariat par défaut', async () => {
      // When
      await searchServicesCiviques(
        { categorie: CategorieEngagement.VOLONTARIAT },
        1
      )

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=volontariat_sapeurs_pompiers&typeMission=volontariat_reserve_operationnelle&page=1&limit=10',
        'accessToken'
      )
    })

    it('cherche le volontariat « avec qui » et ses domaines', async () => {
      // When
      await searchServicesCiviques(
        {
          categorie: CategorieEngagement.VOLONTARIAT,
          typesVolontariat: [TypeMissionEngagement.RESERVE_OPERATIONNELLE],
          domaines: ['logistique', 'entretien', 'sante'],
        },
        1
      )

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=volontariat_reserve_operationnelle&page=1&limit=10&domaine=sante&domaine=batiment-industrie-logistique',
        'accessToken'
      )
    })

    it('parse la date de fin de la période', async () => {
      // When
      await searchServicesCiviques(
        { categorie: CategorieEngagement.BENEVOLAT, dateFin: '2022-11-30' },
        1
      )

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=benevolat&page=1&limit=10&dateDeDebutMaximum=2022-11-30T23%3A59%3A59.999%2B01%3A00',
        'accessToken'
      )
    })

    it('lit le type de mission de chaque résultat', async () => {
      // Given
      ;(apiGet as jest.Mock).mockResolvedValue({
        content: {
          pagination: { total: 1 },
          results: [{ ...unServiceCiviqueJson(), typeMission: 'benevolat' }],
        },
      })

      // When
      const { offres } = await searchServicesCiviques(
        { categorie: CategorieEngagement.BENEVOLAT },
        1
      )

      // Then
      expect(offres[0].typeMission).toEqual(TypeMissionEngagement.BENEVOLAT)
    })

    it('parse le rayon', async () => {
      // When
      await searchServicesCiviques({ rayon: 43 }, 3)

      // Then
      expect(apiGet).toHaveBeenCalledWith(
        '/offres-engagement?typeMission=service_civique&page=3&limit=10&distance=43',
        'accessToken'
      )
    })
  })
})
