import { StatutEvenement } from 'interfaces/evenement'

export type Session = {
  session: {
    id: string
    nom: string
    dateHeureDebut: string
    dateHeureFin: string
    dateMaxInscription: string
    dateMaxDesinscription: string
    lieu: string
    nbPlacesDisponibles?: number
    estVisible: boolean
    autoinscription: boolean
    autodesinscription: boolean
    animateur?: string
    commentaire?: string
    statut: StatutEvenement
  }
  offre: {
    titre: string
    theme: string
    type: string
    description?: string
    partenaire?: string
  }
  inscriptions: Array<{
    idJeune: string
    nom: string
    prenom: string
    statut: string
  }>
}
export type InformationBeneficiaireSession = {
  idJeune: string
  statut: string
  commentaire?: string
  nom?: string
  prenom?: string
}

export type ConflitInscriptionSession = {
  jeune: { id: string; nom: string; prenom: string }
  evenements: Array<{
    id: string
    titre: string
    type: string
    dateHeureDebut: string
    dateHeureFin: string
  }>
}

export const StatutBeneficiaire = {
  PRESENT: 'PRESENT',
  INSCRIT: 'INSCRIT',
  DESINSCRIT: 'DESINSCRIT',
  REFUS_JEUNE: 'REFUS_JEUNE',
  REFUS_TIERS: 'REFUS_TIERS',
}

export function estAClore(session: Session) {
  return session.session.statut === StatutEvenement.AClore
}

export function estClose(session: Session) {
  return session.session.statut === StatutEvenement.Close
}
