'use client'

import { apm } from '@elastic/apm-rum'
import { ThemeProvider } from 'next-themes'
import React, { ReactNode, useState } from 'react'

import ClientOnlyContainer from 'components/ClientOnlyContainer'
import {
  BeneficiaireFromListe,
  compareBeneficiairesByNom,
  extractBeneficiaireWithActivity,
} from 'interfaces/beneficiaire'
import { Conseiller } from 'interfaces/conseiller'
import { estPassEmploi } from 'interfaces/structure'
import { ActualitesProvider } from 'utils/actualitesContext'
import { AlerteProvider } from 'utils/alerteContext'
import { ChatCredentialsProvider } from 'utils/chat/chatCredentialsContext'
import { ChatsProvider } from 'utils/chat/chatsContext'
import { CurrentConversationProvider } from 'utils/chat/currentConversationContext'
import { ListeSelectionneeProvider } from 'utils/chat/listeSelectionneeContext'
import { ShowRubriqueListeProvider } from 'utils/chat/showRubriqueListeContext'
import {
  ConseillerProvider,
  useConseiller,
} from 'utils/conseiller/conseillerContext'
import { TropDeRequetesError } from 'utils/httpClient'
import { MobileViewportProvider } from 'utils/mobileViewportContext'
import { PortefeuilleProvider } from 'utils/portefeuilleContext'

export type ChargementImpossible = {
  tropDeRequetes: boolean
  delaiSecondes?: number
}

export default function AppContextProviders({
  conseiller,
  portefeuille,
  chargementImpossible,
  children,
}: {
  conseiller?: Conseiller
  portefeuille?: BeneficiaireFromListe[]
  chargementImpossible?: ChargementImpossible
  children: ReactNode
}) {
  // Les providers ne lisent leur valeur qu'au montage. Quand le layout est rafraîchi
  // (bouton Réessayer) sans pouvoir recharger le conseiller, on garde donc celui déjà
  // affiché, avec le menu. Sans conseiller déjà chargé (premier affichage), on échoue.
  const [chargementInitial] = useState(
    conseiller && portefeuille ? { conseiller, portefeuille } : undefined
  )
  if (!chargementInitial) throw erreurDeChargement(chargementImpossible)

  const conseillerAffiche = conseiller ?? chargementInitial.conseiller
  const portefeuilleTrie = (portefeuille ?? chargementInitial.portefeuille)
    .map(extractBeneficiaireWithActivity)
    .sort(compareBeneficiairesByNom)

  apm.setUserContext({
    id: conseillerAffiche.id,
    username: `${conseillerAffiche.firstName} ${conseillerAffiche.lastName}`,
    email: conseillerAffiche.email,
  })

  return (
    <MobileViewportProvider>
      <ConseillerProvider conseiller={conseillerAffiche}>
        <PortefeuilleProvider portefeuille={portefeuilleTrie}>
          <ActualitesProvider>
            <ChatCredentialsProvider>
              <ChatsProvider>
                <CurrentConversationProvider>
                  <ShowRubriqueListeProvider>
                    <ListeSelectionneeProvider>
                      <AlerteProvider>
                        <ClientOnlyContainer>
                          <ThemeDuConseiller>{children}</ThemeDuConseiller>
                        </ClientOnlyContainer>
                      </AlerteProvider>
                    </ListeSelectionneeProvider>
                  </ShowRubriqueListeProvider>
                </CurrentConversationProvider>
              </ChatsProvider>
            </ChatCredentialsProvider>
          </ActualitesProvider>
        </PortefeuilleProvider>
      </ConseillerProvider>
    </MobileViewportProvider>
  )
}

function erreurDeChargement(
  chargementImpossible: ChargementImpossible | undefined
): Error {
  if (chargementImpossible?.tropDeRequetes)
    return new TropDeRequetesError(chargementImpossible.delaiSecondes)
  return new Error('Chargement de l’espace conseiller impossible')
}

// Lit le conseiller du contexte : l'habillage suit un changement de dispositif sans rechargement.
function ThemeDuConseiller({ children }: Readonly<{ children: ReactNode }>) {
  const [conseiller] = useConseiller()
  const theme = estPassEmploi(conseiller.structure) ? 'darker' : 'neutral'

  return (
    <ThemeProvider
      defaultTheme={'neutral'}
      themes={['neutral', 'darker']}
      forcedTheme={theme}
    >
      {children}
    </ThemeProvider>
  )
}
