import { redirect } from 'next/navigation'
import { getSession } from 'next-auth/react'

import { RefreshTemporairementImpossible } from 'utils/auth/erreursRefresh'
import { toEcsError } from 'utils/monitoring/ecsHelpers'
import { captureError } from 'utils/monitoring/elastic'
import { rootLogger } from 'utils/monitoring/logger'
import { navigateTo } from 'utils/navigation'
import {
  digestTropDeRequetes,
  lireRetryAfter,
  messageTropDeRequetes,
  signalerTropDeRequetes,
  TITRE_TROP_DE_REQUETES,
} from 'utils/tropDeRequetes'

// ── Types publics ────────────────────────────────────────────────────────────

export type CorpsErreurApi = { code: string } & Record<string, unknown>

export class ApiError implements Error {
  name = 'API_ERROR'

  constructor(
    readonly statusCode: number,
    readonly message: string,
    readonly corps?: CorpsErreurApi
  ) {}
}

export class TropDeRequetesError extends ApiError {
  readonly digest: string

  constructor(readonly delaiSecondes?: number) {
    super(
      429,
      `${TITRE_TROP_DE_REQUETES}. ${messageTropDeRequetes(delaiSecondes)}`
    )
    this.digest = digestTropDeRequetes(delaiSecondes)
  }
}

export class UnexpectedError implements Error {
  name = 'UNEXPECTED_ERROR'

  constructor(readonly message: string) {}
}

// Refus qui passera en réessayant : rate limit, erreur serveur ou réseau.
export function estUnRefusTemporaire(erreur: unknown): boolean {
  if (erreur instanceof ApiError)
    return erreur.statusCode === 429 || erreur.statusCode >= 500
  return erreur instanceof UnexpectedError
}

export interface FetchOptions {
  // Sur 401, déconnecte le conseiller (redirection federated-logout). true par défaut.
  // Passer false quand le 401 peut venir d'une ressource tierce (ex : token France
  // Travail du bénéficiaire refusé par l'API partenaire) et ne doit donc PAS déconnecter
  // le conseiller : l'appelant reçoit alors une ApiError(401) à traiter lui-même.
  logoutOn401?: boolean
}

// ── API publique ─────────────────────────────────────────────────────────────

export async function fetchJson(
  path: string,
  reqInit?: RequestInit,
  options?: FetchOptions
): Promise<{ content: any; headers: Headers }> {
  const response = await callFetch(path, reqInit, options)

  const contentType = response.headers.get('content-type')
  if (contentType?.includes('application/json')) {
    return { content: await response.json(), headers: response.headers }
  }
  return { content: undefined, headers: response.headers }
}

export async function fetchNoContent(
  path: string,
  reqInit?: RequestInit,
  options?: FetchOptions
): Promise<void> {
  await callFetch(path, reqInit, options)
}

// ── Implémentation ───────────────────────────────────────────────────────────

async function callFetch(
  path: string,
  reqInit?: RequestInit,
  options?: FetchOptions
): Promise<Response> {
  const method = reqInit?.method ?? 'GET'
  const startTime = Date.now()

  // Parse URL best-effort (path may be relative in some call sites)
  let parsedUrl: URL | undefined
  try {
    parsedUrl = new URL(path)
  } catch {
    // relative URL — skip domain/path extraction
  }

  let response: Response
  try {
    response = await fetch(path, reqInit)
  } catch (e) {
    const error = new UnexpectedError(
      (e as Error).message || 'Unexpected error'
    )
    rootLogger.error(
      {
        event: {
          action: 'external_api_call',
          outcome: 'failure',
          duration: nsFrom(startTime),
        },
        context: 'ApiClient',
        http: { request: { method } },
        ...(parsedUrl
          ? {
              url: {
                full: parsedUrl.href,
                path: parsedUrl.pathname,
                domain: parsedUrl.hostname,
              },
            }
          : {}),
        error: toEcsError(error),
      },
      'external_api_call'
    )
    captureError(error)
    throw error
  }

  const duration = nsFrom(startTime)

  if (!response.ok) {
    await handleHttpError(response, {
      method,
      parsedUrl,
      duration,
      logoutOn401: options?.logoutOn401 ?? true,
    })
  } else {
    rootLogger.info(
      {
        event: { action: 'external_api_call', outcome: 'success', duration },
        context: 'ApiClient',
        http: {
          request: { method },
          response: { status_code: response.status },
        },
        ...(parsedUrl
          ? {
              url: {
                full: parsedUrl.href,
                path: parsedUrl.pathname,
                domain: parsedUrl.hostname,
              },
            }
          : {}),
      },
      'external_api_call'
    )
  }

  return response
}

async function handleHttpError(
  response: Response,
  {
    method,
    parsedUrl,
    duration,
    logoutOn401,
  }: {
    method: string
    parsedUrl: URL | undefined
    duration: number
    logoutOn401: boolean
  }
): Promise<void> {
  if (response.status === 401 && logoutOn401) await deconnecter()

  const error =
    response.status === 429
      ? new TropDeRequetesError(lireRetryAfter(response.headers))
      : await lireApiError(response)
  const level = response.status >= 500 ? 'error' : 'info'

  rootLogger[level](
    {
      event: { action: 'external_api_call', outcome: 'failure', duration },
      context: 'ApiClient',
      http: {
        request: { method },
        response: { status_code: response.status },
      },
      ...(parsedUrl
        ? {
            url: {
              full: parsedUrl.href,
              path: parsedUrl.pathname,
              domain: parsedUrl.hostname,
            },
          }
        : {}),
      error: toEcsError(error),
    },
    'external_api_call'
  )

  if (error instanceof TropDeRequetesError && typeof window !== 'undefined')
    signalerTropDeRequetes(error.delaiSecondes)

  captureError(error)
  throw error
}

async function deconnecter(): Promise<void> {
  const logoutUrl = '/api/auth/federated-logout'
  if (typeof window === 'undefined') redirect(logoutUrl)

  // Côté navigateur, un 401 suit parfois un refresh refusé temporairement par connect
  // (429, 5xx) : la session est gardée et le refresh sera retenté. Un refresh refusé
  // définitivement (RefreshAccessTokenError) déconnecte, comme avant.
  const session = await getSession()
  if (session?.error === RefreshTemporairementImpossible) return

  navigateTo(logoutUrl)
}

// Le corps d'une erreur n'est pas toujours du JSON (page HTML d'un proxy, réponse vide).
async function lireApiError(response: Response): Promise<ApiError> {
  try {
    const json: any = await response.json()
    const corps = typeof json?.code === 'string' ? json : undefined
    return new ApiError(
      response.status,
      json?.message || response.statusText,
      corps
    )
  } catch {
    return new ApiError(response.status, response.statusText)
  }
}

function nsFrom(startMs: number): number {
  return (Date.now() - startMs) * 1_000_000
}
