import { DateTime } from 'luxon'
import { getSession } from 'next-auth/react'

import { apiGet } from 'clients/api.client'
import {
  DetailServiceCiviqueJson,
  jsonToDetailServiceCivique,
  jsonToServiceCiviqueItem,
  ServiceCiviqueItemJson,
} from 'interfaces/json/service-civique'
import {
  BaseServiceCivique,
  CategorieEngagement,
  DetailServiceCivique,
  TYPES_MISSION_VOLONTARIAT,
  TypeMissionEngagement,
} from 'interfaces/offre'
import { Commune } from 'interfaces/referentiel'
import {
  domainesBenevolat,
  domainesVolontariat,
  versActiviteApiEngagement,
} from 'referentiel/engagement'
import { MetadonneesPagination } from 'types/pagination'
import { ApiError } from 'utils/httpClient'

export type SearchServicesCiviquesQuery = {
  // Absent : service civique
  categorie?: CategorieEngagement
  commune?: Commune
  // Service civique : un domaine
  domaine?: string
  // Bénévolat et volontariat : ids de referentiel/engagement
  domaines?: string[]
  activite?: string
  aDistance?: boolean
  ouvertAuxMineurs?: boolean
  accessiblePMR?: boolean
  // Volontariat : « Avec qui » ; vide = les deux types
  typesVolontariat?: TypeMissionEngagement[]
  dateDebut?: string
  dateFin?: string
  rayon?: number
}

export function typesMissionRecherches(
  query: Pick<SearchServicesCiviquesQuery, 'categorie' | 'typesVolontariat'>
): TypeMissionEngagement[] {
  switch (query.categorie) {
    case CategorieEngagement.BENEVOLAT:
      return [TypeMissionEngagement.BENEVOLAT]
    case CategorieEngagement.VOLONTARIAT:
      return query.typesVolontariat?.length
        ? query.typesVolontariat
        : TYPES_MISSION_VOLONTARIAT
    default:
      return [TypeMissionEngagement.SERVICE_CIVIQUE]
  }
}

export async function getServiceCiviqueServerSide(
  idServiceCivique: string,
  accessToken: string
): Promise<DetailServiceCivique | undefined> {
  const serviceCiviqueJson = await getServiceCivique(
    idServiceCivique,
    accessToken
  )

  return (
    serviceCiviqueJson &&
    jsonToDetailServiceCivique(idServiceCivique, serviceCiviqueJson)
  )
}

export async function searchServicesCiviques(
  query: SearchServicesCiviquesQuery,
  page: number
): Promise<{
  offres: BaseServiceCivique[]
  metadonnees: MetadonneesPagination
}> {
  const session = await getSession()
  const accessToken = session!.accessToken

  const LIMIT = 10
  const path = '/offres-engagement'
  const searchParams = buildSearchParams(query, page, LIMIT)
  const { content } = await apiGet<{
    pagination: { total: number }
    results: ServiceCiviqueItemJson[]
  }>(path + '?' + searchParams, accessToken)

  const { pagination, results } = content
  const metadonnees: MetadonneesPagination = {
    nombreTotal: pagination.total,
    nombrePages: Math.ceil(pagination.total / LIMIT),
  }
  return { metadonnees, offres: results.map(jsonToServiceCiviqueItem) }
}

async function getServiceCivique(
  idServiceCivique: string,
  accessToken: string
): Promise<DetailServiceCiviqueJson | undefined> {
  try {
    const { content: serviceCiviqueJson } =
      await apiGet<DetailServiceCiviqueJson>(
        `/offres-engagement/${idServiceCivique}`,
        accessToken
      )
    return serviceCiviqueJson
  } catch (e) {
    if (e instanceof ApiError && e.statusCode === 404) {
      return undefined
    }
    throw e
  }
}

function buildSearchParams(
  query: SearchServicesCiviquesQuery,
  page: number,
  limit: number
): URLSearchParams {
  const searchParams = new URLSearchParams()
  typesMissionRecherches(query).forEach((typeMission) =>
    searchParams.append('typeMission', typeMission)
  )
  searchParams.set('page', page.toString(10))
  searchParams.set('limit', limit.toString(10))

  const {
    commune,
    domaine,
    dateDebut,
    dateFin,
    rayon,
    activite,
    aDistance,
    ouvertAuxMineurs,
    accessiblePMR,
  } = query
  if (commune) {
    searchParams.set('lon', commune.longitude.toString(10))
    searchParams.set('lat', commune.latitude.toString(10))
  }
  if (domaine) searchParams.set('domaine', domaine)
  codesDomaines(query).forEach((code) => searchParams.append('domaine', code))
  if (activite)
    searchParams.set('activite', versActiviteApiEngagement(activite))
  if (aDistance !== undefined)
    searchParams.set('aDistance', aDistance.toString())
  if (ouvertAuxMineurs) searchParams.set('ouvertAuxMineurs', 'true')
  if (accessiblePMR) searchParams.set('accessiblePMR', 'true')
  if (dateDebut)
    searchParams.set('dateDeDebutMinimum', DateTime.fromISO(dateDebut).toISO())
  if (dateFin)
    searchParams.set(
      'dateDeDebutMaximum',
      DateTime.fromISO(dateFin).endOf('day').toISO()
    )
  if (rayon) searchParams.set('distance', rayon.toString(10))

  return searchParams
}

function codesDomaines({
  categorie,
  domaines,
}: SearchServicesCiviquesQuery): string[] {
  if (!domaines?.length) return []
  const referentiel =
    categorie === CategorieEngagement.VOLONTARIAT
      ? domainesVolontariat
      : domainesBenevolat
  const codes = referentiel
    .filter(({ id }) => domaines.includes(id))
    .flatMap(({ codes }) => codes)
  return Array.from(new Set(codes))
}
