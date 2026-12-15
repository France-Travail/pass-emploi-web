import { HydratedJWT, JWT } from 'next-auth/jwt'

import { desItemsBeneficiaires } from 'fixtures/beneficiaire'
import { unConseiller } from 'fixtures/conseiller'

// NEXT_PUBLIC_ : lu aussi côté navigateur, donc figé au build. Jamais en production.
export const ACCES_TEST_ACTIF =
  process.env.NEXT_PUBLIC_AUTH_ACCES_TEST === 'true'

export const PROVIDER_ACCES_TEST = 'acces-test'

export const conseillerAccesTest = unConseiller({
  id: 'conseiller-acces-test',
  firstName: 'Conseiller',
  lastName: 'Test',
  email: 'conseiller.test@acces-test.invalid',
  structureMilo: { id: 'mission-locale-acces-test', nom: 'Mission locale test' },
  dateSignatureCGU: new Date().toISOString(),
})

export const portefeuilleAccesTest = desItemsBeneficiaires()

export function jwtAccesTest(jwt: JWT): HydratedJWT {
  return {
    ...jwt,
    accessToken: 'acces-test',
    idConseiller: conseillerAccesTest.id,
    profilConseiller: conseillerAccesTest.profil,
    structureConseiller: conseillerAccesTest.structure,
    estConseiller: true,
    estSuperviseur: false,
  }
}
