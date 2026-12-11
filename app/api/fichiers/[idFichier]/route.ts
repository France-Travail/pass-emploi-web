import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import getMandatorySessionServerSide from 'utils/auth/getMandatorySessionServerSide'
import { toEcsError } from 'utils/monitoring/ecsHelpers'
import { rootLogger } from 'utils/monitoring/logger'
import { initRequestId } from 'utils/monitoring/requestStore'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ idFichier: string }> }
) {
  const requestId = (await headers()).get('x-request-id')
  if (requestId) initRequestId(requestId)

  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return new Response(null, { status: 403 })

  const { accessToken } = await getMandatorySessionServerSide()

  let urlFichier: string
  try {
    const { idFichier } = await params
    urlFichier = await recupererUrlFichier(idFichier, accessToken, requestId)
  } catch (error) {
    rootLogger.error(
      {
        event: { action: 'request_failed', outcome: 'failure' },
        error: toEcsError(error),
      },
      'request_failed'
    )
    redirect(process.env.NEXTAUTH_URL ?? '')
  }
  redirect(urlFichier)
}

async function recupererUrlFichier(
  idFichier: string,
  accessToken: string,
  requestId: string | null
): Promise<string> {
  const reponse = await fetch(
    `${process.env.NEXT_PUBLIC_API_ENDPOINT}/fichiers/${encodeURIComponent(idFichier)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(requestId && { 'x-request-id': requestId }),
      },
      redirect: 'manual',
    }
  )

  const urlFichier = reponse.headers.get('location')
  if (reponse.status < 300 || reponse.status >= 400 || !urlFichier)
    throw new Error(`Téléchargement du fichier refusé (${reponse.status})`)
  return urlFichier
}
