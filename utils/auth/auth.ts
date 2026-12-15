import type { NextAuthOptions } from 'next-auth'
import { Account, getServerSession, Session } from 'next-auth'
import { HydratedJWT, JWT } from 'next-auth/jwt'
import CredentialsProvider from 'next-auth/providers/credentials'
import KeycloakProvider from 'next-auth/providers/keycloak'
import { signIn } from 'next-auth/react'

import { structureLegacyVersProfil } from 'interfaces/profil'
import {
  ACCES_TEST_ACTIF,
  conseillerAccesTest,
  PROVIDER_ACCES_TEST,
} from 'utils/auth/accesTest'
import { handleJWTAndRefresh } from 'utils/auth/authenticator'
import { toEcsError } from 'utils/monitoring/ecsHelpers'

const providerAccesTest = CredentialsProvider({
  id: PROVIDER_ACCES_TEST,
  name: 'Accès test',
  credentials: {},
  authorize: async () => ({
    id: conseillerAccesTest.id,
    name: `${conseillerAccesTest.firstName} ${conseillerAccesTest.lastName}`,
  }),
})

export const config = {
  providers: [
    KeycloakProvider({
      clientId: process.env.KEYCLOAK_ID || '',
      clientSecret: process.env.KEYCLOAK_SECRET || '',
      issuer: process.env.KEYCLOAK_ISSUER || '',
    }),
    ...(ACCES_TEST_ACTIF ? [providerAccesTest] : []),
  ],
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt' },

  callbacks: {
    async jwt({
      token: jwt,
      account,
    }: {
      token: JWT
      account?: Account | null
    }) {
      return handleJWTAndRefresh({ jwt, account })
    },

    async session({
      session,
      token,
    }: {
      session: Session
      token: HydratedJWT
    }) {
      session.user.id = token.idConseiller ?? ''
      // Sessions ouvertes avant le claim `userProfile` : profil recalculé du legacy.
      session.user.profil =
        token.profilConseiller ??
        structureLegacyVersProfil(token.structureConseiller ?? '')
      session.user.structure = token.structureConseiller ?? ''
      session.user.estConseiller = token.estConseiller ?? false
      session.user.estSuperviseur = token.estSuperviseur ?? false
      session.accessToken = token.accessToken ?? ''
      session.error = (token.error as string) ?? ''
      return session
    },
  },
} satisfies NextAuthOptions

// Use it in server contexts
export function getSessionServerSide(): Promise<Session | null> {
  return getServerSession(config)
}

export async function signinAccesTest() {
  await signIn(PROVIDER_ACCES_TEST, { callbackUrl: '/' })
}

export async function signin(
  provider: string,
  onError: (message: string) => void,
  redirectUrl?: string
) {
  try {
    const callbackUrl: string = redirectUrl
      ? '/?' + new URLSearchParams({ redirectUrl })
      : '/'
    await signIn('keycloak', { callbackUrl }, { kc_idp_hint: provider })
  } catch (error) {
    console.error({ error: toEcsError(error) }, 'auth_failed')
    onError("une erreur est survenue lors de l'authentification")
  }
}
