import { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import React, { ReactNode } from 'react'

import A11yPageTitle from 'components/A11yPageTitle'
import { MODAL_ROOT_ID } from 'components/globals'
import AlerteTropDeRequetes from 'components/layouts/AlerteTropDeRequetes'
import LiensEvitement from 'components/LiensEvitement'
import { titreSite } from 'components/TitrePage'
import { BeneficiaireFromListe } from 'interfaces/beneficiaire'
import {
  Conseiller,
  doitChoisirSonDispositif,
  doitConfirmerSonDispositif,
  doitRenseignerSonAgence,
} from 'interfaces/conseiller'
import { estPassEmploi } from 'interfaces/structure'
import { getBeneficiairesDuConseillerServerSide } from 'services/beneficiaires.service'
import { getConseillerServerSide } from 'services/conseiller.service'
import AppContextProviders, {
  ChargementImpossible,
} from 'utils/AppContextProviders'
import getMandatorySessionServerSide from 'utils/auth/getMandatorySessionServerSide'
import { estUnRefusTemporaire, TropDeRequetesError } from 'utils/httpClient'

const PAGES_SANS_DISPOSITIF = new Set(['/', '/consentement-cgu'])

export async function generateMetadata(): Promise<Metadata> {
  const { user } = await getMandatorySessionServerSide()
  const estUserPassEmploi = estPassEmploi(user.structure)
  const siteTitle = titreSite(user.structure)
  const faviconPath = estUserPassEmploi
    ? '/pass-emploi-favicon.png'
    : '/1j1s-favicon.png'

  return {
    title: { template: '%s - ' + siteTitle, default: siteTitle },
    icons: {
      icon: faviconPath,
      shortcut: faviconPath,
      apple: faviconPath,
    },
  }
}

export default async function LayoutWhenConnected({
  children,
}: {
  children: ReactNode
}) {
  const { accessToken, user } = await getMandatorySessionServerSide()

  let conseiller: Conseiller | undefined
  let portefeuille: BeneficiaireFromListe[] | undefined
  let chargementImpossible: ChargementImpossible | undefined
  try {
    ;[conseiller, portefeuille] = await Promise.all([
      getConseillerServerSide(user, accessToken),
      getBeneficiairesDuConseillerServerSide(user.id, accessToken),
    ])
  } catch (erreur) {
    // Refus temporaire : AppContextProviders garde le conseiller déjà chargé côté navigateur
    // (bouton Réessayer), pour ne pas perdre le menu.
    if (!estUnRefusTemporaire(erreur)) throw erreur
    chargementImpossible = {
      delaiSecondes:
        erreur instanceof TropDeRequetesError
          ? erreur.delaiSecondes
          : undefined,
      tropDeRequetes: erreur instanceof TropDeRequetesError,
    }
  }

  if (
    conseiller &&
    (doitChoisirSonDispositif(conseiller) ||
      doitConfirmerSonDispositif(conseiller) ||
      doitRenseignerSonAgence(conseiller))
  ) {
    const cheminCourant = (await headers()).get('x-current-path') ?? '/'
    if (!PAGES_SANS_DISPOSITIF.has(cheminCourant))
      redirect(`/?${new URLSearchParams({ redirectUrl: cheminCourant })}`)
  }

  return (
    <>
      <AppContextProviders
        conseiller={conseiller}
        portefeuille={portefeuille}
        chargementImpossible={chargementImpossible}
      >
        <A11yPageTitle />
        <LiensEvitement />

        {children}
      </AppContextProviders>

      <AlerteTropDeRequetes />
      <div id={MODAL_ROOT_ID} />
    </>
  )
}
