import {
  BaseServiceCivique,
  DetailServiceCivique,
  estUnTypeMissionEngagement,
  IndemnisationServiceCivique,
  TypeOffre,
} from 'interfaces/offre'

export type ServiceCiviqueItemJson = {
  id: string
  titre: string
  domaine: string

  ville?: string
  organisation?: string
  dateDeDebut?: string
  typeMission?: string
  aDistance?: boolean
  rythme?: string
  activite?: string
}

export type DetailServiceCiviqueJson = {
  domaine: string
  typeMission?: string
  titre: string
  ville?: string
  organisation?: string
  dateDeDebut?: string
  dateDeFin?: string
  description?: string
  lienAnnonce?: string
  adresseOrganisation?: string
  adresseMission?: string
  urlOrganisation?: string
  codeDepartement?: string
  codePostal?: string
  descriptionOrganisation?: string
  aDistance?: boolean
  rythme?: string
  activite?: string
  nombrePlaces?: number
  prerequis?: string[]
  publicsAides?: string[]
  ouvertAuxMineurs?: boolean
  accessiblePMR?: boolean
  indemnisation?: IndemnisationServiceCivique
}

export function jsonToDetailServiceCivique(
  id: string,
  json: DetailServiceCiviqueJson
): DetailServiceCivique {
  const serviceCivique: DetailServiceCivique = {
    type: TypeOffre.SERVICE_CIVIQUE,
    id: id,
    titre: json.titre,
    domaine: json.domaine,
  }

  if (estUnTypeMissionEngagement(json.typeMission))
    serviceCivique.typeMission = json.typeMission
  if (json.ville) serviceCivique.ville = json.ville
  if (json.organisation) serviceCivique.organisation = json.organisation
  if (json.dateDeDebut) serviceCivique.dateDeDebut = json.dateDeDebut
  if (json.dateDeFin) serviceCivique.dateDeFin = json.dateDeFin
  if (json.lienAnnonce) serviceCivique.lienAnnonce = json.lienAnnonce
  if (json.description) serviceCivique.description = json.description
  if (json.descriptionOrganisation)
    serviceCivique.descriptionOrganisation = json.descriptionOrganisation
  if (json.urlOrganisation)
    serviceCivique.urlOrganisation = json.urlOrganisation
  if (json.adresseMission) serviceCivique.adresseMission = json.adresseMission
  if (json.adresseOrganisation)
    serviceCivique.adresseOrganisation = json.adresseOrganisation
  if (json.codeDepartement)
    serviceCivique.codeDepartement = json.codeDepartement
  if (json.codePostal) serviceCivique.codePostal = json.codePostal
  ajouterChampsEngagement(serviceCivique, json)
  if (json.nombrePlaces) serviceCivique.nombrePlaces = json.nombrePlaces
  if (json.prerequis?.length) serviceCivique.prerequis = json.prerequis
  if (json.publicsAides?.length) serviceCivique.publicsAides = json.publicsAides
  if (json.ouvertAuxMineurs !== undefined)
    serviceCivique.ouvertAuxMineurs = json.ouvertAuxMineurs
  if (json.accessiblePMR !== undefined)
    serviceCivique.accessiblePMR = json.accessiblePMR
  if (json.indemnisation) serviceCivique.indemnisation = json.indemnisation

  return serviceCivique
}

export function jsonToServiceCiviqueItem(
  json: ServiceCiviqueItemJson
): BaseServiceCivique {
  const serviceCivique: BaseServiceCivique = {
    type: TypeOffre.SERVICE_CIVIQUE,
    id: json.id,
    titre: json.titre,
    domaine: json.domaine,
  }

  if (estUnTypeMissionEngagement(json.typeMission))
    serviceCivique.typeMission = json.typeMission
  if (json.ville) serviceCivique.ville = json.ville
  if (json.organisation) serviceCivique.organisation = json.organisation
  if (json.dateDeDebut) serviceCivique.dateDeDebut = json.dateDeDebut
  ajouterChampsEngagement(serviceCivique, json)

  return serviceCivique
}

function ajouterChampsEngagement(
  serviceCivique: BaseServiceCivique,
  json: Pick<ServiceCiviqueItemJson, 'aDistance' | 'rythme' | 'activite'>
) {
  if (json.aDistance) serviceCivique.aDistance = true
  if (json.rythme) serviceCivique.rythme = json.rythme
  if (json.activite) serviceCivique.activite = json.activite
}
