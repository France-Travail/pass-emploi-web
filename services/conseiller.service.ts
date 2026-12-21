import { DateTime } from 'luxon'
import { Session } from 'next-auth'
import { getSession } from 'next-auth/react'
import { cache } from 'react'

import { apiDelete, apiGet, apiPost, apiPut } from 'clients/api.client'
import {
  Dispositif,
  DossierMilo,
  IdentiteBeneficiaire,
} from 'interfaces/beneficiaire'
import {
  Conseiller,
  ImpactChangementDispositif,
  MessageInformatif,
  SimpleConseiller,
} from 'interfaces/conseiller'
import { BeneficiaireMiloFormData } from 'interfaces/json/beneficiaire'
import {
  CommunicationsConseillerJson,
  FonctionnalitesConseillerJson,
  ConseillerJson,
  jsonToConseiller,
  jsonToSimpleConseiller,
  SimpleConseillerJson,
} from 'interfaces/json/conseiller'
import { toEcsError } from 'utils/monitoring/ecsHelpers'
import { rootLogger } from 'utils/monitoring/logger'

const getConseillerJson = cache(
  async (idConseiller: string, accessToken: string) => {
    const { content } = await apiGet<ConseillerJson>(
      `/conseillers/${idConseiller}`,
      accessToken
    )
    return content
  }
)

export async function getConseillerServerSide(
  user: Session.HydratedUser,
  accessToken: string
): Promise<Conseiller> {
  const conseillerJson = await getConseillerJson(user.id, accessToken)
  return jsonToConseiller(conseillerJson, user)
}

export async function getMessageInformatifServerSide(
  idConseiller: string,
  accessToken: string
): Promise<MessageInformatif | undefined> {
  try {
    const { content } = await apiGet<CommunicationsConseillerJson>(
      `/conseillers/${idConseiller}/communications`,
      accessToken
    )
    return sansCtaNonSecurise(content.messageInformatif)
  } catch (error) {
    rootLogger.error(
      {
        event: { action: 'request_failed', outcome: 'failure' },
        error: toEcsError(error),
      },
      'Erreur lors de la récupération du message informatif'
    )
    return undefined
  }
}

function sansCtaNonSecurise(
  messageInformatif: MessageInformatif | undefined
): MessageInformatif | undefined {
  if (!messageInformatif?.cta || estUrlHttps(messageInformatif.cta.url))
    return messageInformatif

  const { cta: _cta, ...messageSansCta } = messageInformatif
  return messageSansCta
}

function estUrlHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export async function getFonctionnalitesConseillerServerSide(
  idConseiller: string,
  accessToken: string
): Promise<string[]> {
  try {
    const { content } = await apiGet<FonctionnalitesConseillerJson>(
      `/conseillers/${idConseiller}/fonctionnalites`,
      accessToken
    )
    return content.fonctionnalites
  } catch (error) {
    rootLogger.error(
      {
        event: { action: 'request_failed', outcome: 'failure' },
        error: toEcsError(error),
      },
      'Erreur lors de la récupération des fonctionnalités du conseiller'
    )
    return []
  }
}

export async function getConseillers(
  recherche: string
): Promise<SimpleConseiller[]> {
  const session = await getSession()
  const { content } = await apiGet<SimpleConseillerJson[]>(
    `/conseillers?q=${recherche}`,
    session!.accessToken
  )
  return content.map(jsonToSimpleConseiller)
}

export async function modifierAgence({
  id,
  nom,
}: {
  id?: string
  nom: string
}): Promise<void> {
  const session = await getSession()
  const agence = id ? { id } : { nom }
  return apiPut(
    `/conseillers/${session!.user.id}`,
    { agence },
    session!.accessToken
  )
}

export async function getImpactChangementDispositif(
  idConseiller: string
): Promise<ImpactChangementDispositif> {
  const session = await getSession()
  const { content } = await apiGet<ImpactChangementDispositif>(
    `/conseillers/${idConseiller}/changement-dispositif`,
    session!.accessToken
  )
  return content
}

export async function modifierDispositif(
  dispositif: Dispositif
): Promise<void> {
  const session = await getSession()
  return apiPut(
    `/conseillers/${session!.user.id}`,
    { dispositif },
    session!.accessToken
  )
}

export async function modifierDateSignatureCGU(date: DateTime): Promise<void> {
  const session = await getSession()
  return apiPut(
    `/conseillers/${session!.user.id}`,
    { dateSignatureCGU: date },
    session!.accessToken
  )
}

export async function modifierDateVisionnageActus(
  date: DateTime
): Promise<void> {
  const session = await getSession()
  return apiPut(
    `/conseillers/${session!.user.id}`,
    { dateVisionnageActus: date },
    session!.accessToken
  )
}

export async function modifierNotificationsSonores(
  idConseiller: string,
  hasNotificationsSonores: boolean
): Promise<void> {
  const session = await getSession()
  return apiPut(
    `/conseillers/${idConseiller}`,
    { notificationsSonores: hasNotificationsSonores },
    session!.accessToken
  )
}

export async function getDossierJeune(
  idDossier: string
): Promise<DossierMilo | undefined> {
  const session = await getSession()
  const { content: dossier } = await apiGet<DossierMilo | undefined>(
    `/conseillers/milo/dossiers/${idDossier}`,
    session!.accessToken
  )
  return dossier
}

export async function createCompteJeuneMilo(
  newJeune: BeneficiaireMiloFormData,
  options?: { surcharge?: boolean }
): Promise<IdentiteBeneficiaire> {
  const session = await getSession()
  const surcharge = options?.surcharge

  const { content } = await apiPost<IdentiteBeneficiaire>(
    `/conseillers/milo/jeunes`,
    {
      ...newJeune,
      idConseiller: session!.user.id,
      surcharge,
    },
    session!.accessToken
  )
  return content
}

export async function recupererBeneficiaires(): Promise<void> {
  const session = await getSession()
  await apiPost(
    `/conseillers/${session!.user.id}/recuperer-mes-jeunes`,
    {},
    session!.accessToken
  )
}

export async function supprimerConseiller(idConseiller: string): Promise<void> {
  const session = await getSession()
  await apiDelete(`/conseillers/${idConseiller}`, session!.accessToken)
}
