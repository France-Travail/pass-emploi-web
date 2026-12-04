import { isIP } from 'node:net'

import { pinoSerializers } from './ecsHelpers'

type ValeurEnTete = string | string[] | undefined

interface RequeteSerialisee {
  method?: string
  url?: string
  headers?: Record<string, ValeurEnTete>
  remoteAddress?: string
}

export const pinoHttpSerializers = {
  ...pinoSerializers,
  req: (req: RequeteSerialisee) => ({
    method: req.method,
    url: req.url,
    client_ip: resoudreIpClient(req.headers ?? {}, req.remoteAddress),
  }),
}

export function resoudreIpClient(
  enTetes: Record<string, ValeurEnTete>,
  adresseSocket?: string
): string | undefined {
  return (
    ipDepuisForwarded(premiereValeur(enTetes['forwarded'])) ||
    premiereValeur(enTetes['x-real-ip']) ||
    adresseSocket ||
    undefined
  )
}

function ipDepuisForwarded(forwarded?: string): string | undefined {
  const premiereEntree = forwarded?.split(',')[0] ?? ''
  for (const parametre of premiereEntree.split(';')) {
    const [nom, ...valeur] = parametre.split('=')
    if (nom.trim().toLowerCase() !== 'for') continue

    const ip = sansPort(
      valeur
        .join('=')
        .trim()
        .replace(/^"(.*)"$/, '$1')
    )
    return isIP(ip) ? ip : undefined
  }
  return undefined
}

function sansPort(valeur: string): string {
  const ipv6EntreCrochets = /^\[([^\]]+)\](?::\d+)?$/.exec(valeur)
  if (ipv6EntreCrochets) return ipv6EntreCrochets[1]

  const ipv4AvecPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(valeur)
  return ipv4AvecPort ? ipv4AvecPort[1] : valeur
}

function premiereValeur(valeur: ValeurEnTete): string | undefined {
  return Array.isArray(valeur) ? valeur[0] : valeur
}
