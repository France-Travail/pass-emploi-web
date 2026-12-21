const BASE = 'https://chemin.interne'

export function cheminInterne(url?: string | null): string | undefined {
  if (!url?.startsWith('/')) return undefined
  const { origin, pathname, search, hash } = new URL(url, BASE)
  return origin === BASE ? pathname + search + hash : undefined
}
