import { DateTime } from 'luxon'
import { getSession } from 'next-auth/react'
import sanitizeHtml from 'sanitize-html'

import {
  apiDeleteWithResponse,
  apiGet,
  apiPost,
  apiPutWithResponse,
} from 'clients/api.client'
import { ActualiteMessage } from 'interfaces/actualiteMilo'
import {
  ActualitesRaw,
  ArticleCouleur,
  ArticleJson,
  EtiquetteArticle,
  TagJson,
} from 'interfaces/actualites'
import { ActualiteJson } from 'interfaces/json/actualite'
import { Structure } from 'interfaces/structure'
import { fetchJson } from 'utils/httpClient'

export async function getActualites(
  structure: Structure
): Promise<ActualitesRaw | undefined> {
  const urlTags = process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_TAGS
  const urlActualites = getUrlActualites(structure)
  if (!urlTags || !urlActualites) return

  const [{ content: tagsJson }, { content: articlesJson }]: [
    { content: TagJson[] },
    { content: ArticleJson[] },
  ] = await Promise.all([fetchJson(urlTags), fetchJson(urlActualites)])
  if (!articlesJson.length) return

  return [...articlesJson]
    .sort(comparerArticles)
    .map((article: ArticleJson) => ({
      id: article.id,
      titre: extraireTitreAssaini(article),
      etiquettes: extraireEtiquettes(article, tagsJson),
      contenu: extraireContenuAssaini(article),
      dateDerniereModification: article.modified,
    }))
}

function comparerArticles(a1: ArticleJson, a2: ArticleJson) {
  const stickyFirst = Number(a2.sticky) - Number(a1.sticky)
  if (stickyFirst !== 0) return stickyFirst

  return new Date(a2.modified).getTime() - new Date(a1.modified).getTime()
}

function extraireTitreAssaini({ title }: ArticleJson): string {
  return sanitizeHtml(title.rendered, {
    allowedTags: [],
    allowedAttributes: {},
  })
}

function extraireContenuAssaini({ content }: ArticleJson): string {
  return sanitizeHtml(content.rendered, {
    disallowedTagsMode: 'recursiveEscape',
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
  })
}

function extraireEtiquettes(
  article: ArticleJson,
  tagsJson: TagJson[]
): EtiquetteArticle[] {
  return article.tags
    .map((idTag) => tagsJson.find(({ id }) => id === idTag))
    .filter((tag) => tag !== undefined)
    .map((tag) => ({
      id: tag.id,
      nom: tag.name,
      couleur: toCouleurArticle(tag.description),
    }))
}

function toCouleurArticle(couleur: string): ArticleCouleur | undefined {
  if ((couleur as ArticleCouleur) === couleur) return couleur
}

function getUrlActualites(structure: Structure): string {
  switch (structure) {
    case 'MILO':
      return process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_MILO_LINK as string
    case 'POLE_EMPLOI':
      return process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_FT_CEJ_LINK as string
    case 'CONSEIL_DEPT':
      return process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_CD_LINK as string
    case 'AVENIR_PRO':
      return process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_AVENIR_PRO_LINK as string
    case 'POLE_EMPLOI_AIJ':
      return process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_AIJ_LINK as string
    case 'POLE_EMPLOI_BRSA':
    case 'FT_ACCOMPAGNEMENT_GLOBAL':
    case 'FT_ACCOMPAGNEMENT_INTENSIF':
    case 'FT_EQUIP_EMPLOI_RECRUT':
      return process.env
        .NEXT_PUBLIC_WORDPRESS_ACTUS_ACCOMPAGNEMENTS_INTENSIFS_LINK as string
  }
}

export async function getActualitesMissionLocaleClientSide(): Promise<
  ActualiteMessage[]
> {
  const session = await getSession()
  if (!session) return []
  return getActualitesMissionLocale(session.user.id, session.accessToken)
}

export async function getActualitesMissionLocale(
  idConseiller: string,
  accessToken: string
): Promise<ActualiteMessage[]> {
  const { content } = await apiGet<{ actualites: ActualiteJson[] }>(
    `/conseillers/milo/${idConseiller}/actualites`,
    accessToken
  )
  return content.actualites.map((actualite) => mapToActualitesMilo(actualite))
}

export async function creerActualiteMissionLocaleClientSide(
  titre: string,
  contenu: string,
  titreLien?: string,
  lien?: string
): Promise<ActualiteMessage> {
  const session = await getSession()
  if (!session) throw new Error('Session expirée')
  const { user, accessToken } = session

  const actualiteJson = await creerActualiteMissionLocale(
    user.id,
    titre,
    contenu,
    accessToken,
    titreLien,
    lien
  )

  return mapToActualitesMilo(actualiteJson)
}

export async function creerActualiteMissionLocale(
  idConseiller: string,
  titre: string,
  contenu: string,
  accessToken: string,
  titreLien?: string,
  lien?: string
): Promise<ActualiteJson> {
  const payload: {
    titre: string
    contenu: string
    titreLien?: string
    lien?: string
  } = { titre, contenu }

  if (titreLien) payload.titreLien = titreLien
  if (lien) payload.lien = lien

  const { content } = await apiPost<ActualiteJson>(
    `/conseillers/milo/${idConseiller}/actualites`,
    payload,
    accessToken
  )
  return content
}

export async function modifierActualiteMissionLocaleClientSide(
  id: string,
  titre: string,
  contenu: string,
  titreLien?: string,
  lien?: string
): Promise<ActualiteMessage> {
  const session = await getSession()
  if (!session) throw new Error('Session expirée')
  const actualiteModifiee = await modifierActualiteMissionLocale(
    session.user.id,
    id,
    titre,
    contenu,
    session.accessToken,
    titreLien,
    lien
  )
  return mapToActualitesMilo(actualiteModifiee)
}

export async function modifierActualiteMissionLocale(
  idConseiller: string,
  id: string,
  titre: string,
  contenu: string,
  accessToken: string,
  titreLien?: string,
  lien?: string
): Promise<ActualiteJson> {
  const payload: {
    titre: string
    contenu: string
    titreLien?: string
    lien?: string
  } = { titre, contenu }

  if (titreLien) payload.titreLien = titreLien
  if (lien) payload.lien = lien

  const { content } = await apiPutWithResponse<ActualiteJson>(
    `/conseillers/milo/${idConseiller}/actualites/${id}`,
    payload,
    accessToken
  )
  return content
}

export async function supprimerActualiteMissionLocaleClientSide(
  id: string
): Promise<DateTime> {
  const session = await getSession()
  if (!session) throw new Error('Session expirée')
  const { dateSuppression } = await supprimerActualiteMissionLocale(
    session.user.id,
    id,
    session.accessToken
  )

  return DateTime.fromISO(dateSuppression)
}

export async function supprimerActualiteMissionLocale(
  idConseiller: string,
  id: string,
  accessToken: string
): Promise<{ dateSuppression: string }> {
  const { content } = await apiDeleteWithResponse<{ dateSuppression: string }>(
    `/conseillers/milo/${idConseiller}/actualites/${id}`,
    accessToken
  )
  return content
}

function mapToActualitesMilo(actualiteJson: ActualiteJson): ActualiteMessage {
  return {
    id: actualiteJson.id,
    titre: actualiteJson.titre,
    contenu: actualiteJson.contenu,
    dateCreation: DateTime.fromISO(actualiteJson.dateCreation),
    dateSuppression: actualiteJson.dateSuppression
      ? DateTime.fromISO(actualiteJson.dateSuppression)
      : undefined,
    titreLien: actualiteJson.titreLien,
    lien: actualiteJson.lien,
    proprietaire: actualiteJson.proprietaire,
    prenomNomConseiller: actualiteJson.prenomNomConseiller,
  }
}
