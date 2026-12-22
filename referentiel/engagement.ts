// Référentiels de la recherche de bénévolat et de volontariat, calqués sur
// les maquettes de l'app. Les codes sont ceux de l'API Engagement.

export type DomaineEngagement = {
  id: string
  libelle: string
  codes: string[]
}

export const domainesBenevolat: DomaineEngagement[] = [
  {
    id: 'solidarite-insertion',
    libelle: 'Solidarité et insertion',
    codes: ['solidarite-insertion'],
  },
  { id: 'education', libelle: 'Éducation pour tous', codes: ['education'] },
  {
    id: 'culture-loisirs',
    libelle: 'Art et culture pour tous',
    codes: ['culture-loisirs'],
  },
  {
    id: 'environnement',
    libelle: 'Protection de la nature',
    codes: ['environnement'],
  },
  {
    id: 'benevolat-competences',
    libelle: 'Bénévolat de compétences',
    codes: ['benevolat-competences'],
  },
  { id: 'sport', libelle: 'Sport pour tous', codes: ['sport'] },
  { id: 'sante', libelle: 'Santé pour tous', codes: ['sante'] },
  {
    id: 'prevention-protection',
    libelle: 'Prévention et protection',
    codes: ['prevention-protection'],
  },
  {
    id: 'humanitaire',
    libelle: 'Coopération internationale',
    codes: ['humanitaire'],
  },
  {
    id: 'memoire-et-citoyennete',
    libelle: 'Mémoire et citoyenneté',
    codes: ['memoire-et-citoyennete'],
  },
]

// Les maquettes nomment des domaines que l'API Engagement n'a pas : chacun
// est rapproché du domaine de l'API le plus proche. Aucune mission de
// volontariat n'est publiée aujourd'hui pour vérifier ce rapprochement.
export const domainesVolontariat: DomaineEngagement[] = [
  { id: 'secours', libelle: 'Secours', codes: ['prevention-protection'] },
  { id: 'sante', libelle: 'Santé', codes: ['sante'] },
  { id: 'informatique', libelle: 'Informatique', codes: ['numerique'] },
  {
    id: 'logistique',
    libelle: 'Logistique',
    codes: ['batiment-industrie-logistique'],
  },
  {
    id: 'entretien',
    libelle: 'Entretien',
    codes: ['batiment-industrie-logistique'],
  },
  {
    id: 'administration',
    libelle: 'Administration',
    codes: ['gestion-finance-droit'],
  },
  {
    id: 'operations',
    libelle: 'Opérations',
    codes: ['service-public-defense-securite'],
  },
]

// Activités présentes dans les missions de bénévolat de l'API Engagement
// (relevé de décembre 2026) : l'API n'en publie pas la liste.
export const activitesEngagement: string[] = [
  'Accueil de public',
  'Activités manuelles',
  'Aide psychologique',
  'Alphabétisation',
  'Animation',
  'Collecte',
  'Communication',
  'Comptabilité finance',
  'Distribution',
  'Documentation traduction',
  'Encadrement d’équipes',
  'Gestion de projets',
  'Gestion recherche des partenariats',
  'Informatique',
  'Jardinage',
  'Juridique',
  'Logistique',
  'Lutte contre l’isolement',
  'Mentorat parrainage',
  'Prévention',
  'Ramassage de déchets',
  'Recrutement',
  'Responsabilités associatives',
  'Santé soins',
  'Secourisme',
  'Sensibilisation',
  'Soins aux animaux',
  'Soutien scolaire',
  'Tâches administratives',
  'Autre',
]

// L'API Engagement écrit les apostrophes droites
export function versActiviteApiEngagement(activite: string): string {
  return activite.replaceAll('’', "'")
}

const libellesPublicsAides: Record<string, string> = {
  any_public: 'Tous publics',
  children: 'Enfants',
  parents: 'Parents',
  seniors: 'Personnes âgées',
  people_in_difficulty: 'Personnes en difficulté',
  people_being_excluded: 'Personnes en situation d’exclusion',
  persons_with_disabilities: 'Personnes en situation de handicap',
  people_sick: 'Personnes malades',
  refugees: 'Personnes réfugiées',
}

export function libellePublicAide(code: string): string {
  return libellesPublicsAides[code] ?? code
}

const libellesDomaines: Record<string, string> = {
  animaux: 'Animaux',
  autre: 'Autre',
  'batiment-industrie-logistique': 'Bâtiment, industrie et logistique',
  'benevolat-competences': 'Bénévolat de compétences',
  communication: 'Communication',
  'culture-loisirs': 'Art et culture',
  education: 'Éducation',
  emploi: 'Emploi',
  environnement: 'Protection de la nature',
  'gestion-finance-droit': 'Gestion, finance et droit',
  humanitaire: 'Coopération internationale',
  'memoire-et-citoyennete': 'Mémoire et citoyenneté',
  numerique: 'Numérique',
  'prevention-protection': 'Prévention et protection',
  recherche: 'Recherche',
  sante: 'Santé',
  'service-public-defense-securite': 'Défense et sécurité',
  sport: 'Sport',
  'solidarite-insertion': 'Solidarité et insertion',
  'vivre-ensemble': 'Vivre ensemble',
}

export function libelleDomaineEngagement(code: string): string {
  return libellesDomaines[code] ?? code
}
