// « //hote » et « /\hote » sont lus comme des URL absolues par les navigateurs :
// on ne renvoie que vers un chemin du site.
export function cheminInterne(url?: string | null): string | undefined {
  if (!url?.startsWith('/') || /^\/[\\/]/.test(url)) return undefined
  return url
}
