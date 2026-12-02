// Refus du rate limit (429) : message affiché au conseiller et transport du délai
// `Retry-After` jusqu'à l'écran qui l'affiche.

const PREFIXE_DIGEST = 'TROP_DE_REQUETES;'
const EVENEMENT_TROP_DE_REQUETES = 'trop-de-requetes'

export function lireRetryAfter(headers?: Headers): number | undefined {
  const valeur = headers?.get('Retry-After')
  if (!valeur) return undefined
  const secondes = Number(valeur)
  return Number.isFinite(secondes) && secondes >= 0
    ? Math.ceil(secondes)
    : undefined
}

export const TITRE_TROP_DE_REQUETES =
  'Une erreur est survenue suite à de nombreuses requêtes'

export function messageTropDeRequetes(delaiSecondes?: number): string {
  return `Veuillez réessayer dans ${formaterDelai(delaiSecondes)}.`
}

// Next masque en production le message des erreurs serveur avant de les passer à error.tsx,
// mais conserve un `digest` fourni par l'erreur : c'est lui qui porte le délai.
export function digestTropDeRequetes(delaiSecondes?: number): string {
  return PREFIXE_DIGEST + (delaiSecondes ?? '')
}

export function lireTropDeRequetes(
  erreur: unknown
): { delaiSecondes?: number } | undefined {
  const digest = (erreur as { digest?: unknown } | null | undefined)?.digest
  if (typeof digest !== 'string' || !digest.startsWith(PREFIXE_DIGEST))
    return undefined

  const delai = digest.slice(PREFIXE_DIGEST.length)
  return { delaiSecondes: delai ? Number(delai) : undefined }
}

// Côté navigateur, un 429 dans un formulaire ne remonte à aucun error.tsx :
// l'alerte globale (AlerteTropDeRequetes) écoute cet événement.
export function signalerTropDeRequetes(delaiSecondes?: number): void {
  window.dispatchEvent(
    new CustomEvent(EVENEMENT_TROP_DE_REQUETES, { detail: delaiSecondes })
  )
}

export function ecouterTropDeRequetes(
  callback: (delaiSecondes?: number) => void
): () => void {
  const listener = (event: Event) =>
    callback((event as CustomEvent<number | undefined>).detail)
  window.addEventListener(EVENEMENT_TROP_DE_REQUETES, listener)
  return () => window.removeEventListener(EVENEMENT_TROP_DE_REQUETES, listener)
}

function formaterDelai(delaiSecondes?: number): string {
  if (!delaiSecondes || delaiSecondes <= 0) return 'quelques instants'
  if (delaiSecondes < 60) return pluriel(delaiSecondes, 'seconde')
  return pluriel(Math.ceil(delaiSecondes / 60), 'minute')
}

function pluriel(nombre: number, unite: string): string {
  return `${nombre} ${unite}${nombre > 1 ? 's' : ''}`
}
