'use client'

import { withTransaction } from '@elastic/apm-rum-react'
import { DateTime } from 'luxon'
import { useRouter } from 'next/navigation'
import React, { useRef, useState } from 'react'

import DossierBeneficiaireMilo from 'components/jeune/DossierBeneficiaireMilo'
import FormulaireRechercheDossier from 'components/jeune/FormulaireRechercheDossier'
import { DossierMilo } from 'interfaces/beneficiaire'
import { BeneficiaireMiloFormData } from 'interfaces/json/beneficiaire'
import { AlerteParam } from 'referentiel/alerteParam'
import { OptionsCreationCompteJeuneMilo } from 'services/conseiller.service'
import { useAlerte } from 'utils/alerteContext'
import useMatomo from 'utils/analytics/useMatomo'
import { ApiError } from 'utils/httpClient'
import { usePortefeuille } from 'utils/portefeuilleContext'

import LabelDeuxEtapes from '../../../../../../components/ui/Form/LabelDeuxEtapes'
import AlertLink from '../../../../../../components/ui/Notifications/AlertLink'
import FailureAlert from '../../../../../../components/ui/Notifications/FailureAlert'

interface EmailExistantError {
  email?: string
  id: string | undefined
}

interface RattachementAConfirmer {
  prenom: string
  nom: string
}

const CODE_JEUNE_SANS_CONSEILLER_A_RATTACHER =
  'JEUNE_SANS_CONSEILLER_A_RATTACHER'

function CreationBeneficiaireMiloPage({
  fonctionnalites,
  dossierMilo,
}: {
  fonctionnalites?: string[]
  dossierMilo?: string
}) {
  const router = useRouter()
  const [_, setAlerte] = useAlerte()
  const [portefeuille, setPortefeuille] = usePortefeuille()

  const etapeRef = useRef<HTMLDivElement>(null)
  const [etape, setEtape] = useState<1 | 2>(1)
  const dossierBeneficiaireRef = useRef<{ focusRetour: () => void }>(null)

  const [dossier, setDossier] = useState<DossierMilo | undefined>()
  const [erreurDossier, setErreurDossier] = useState<string | undefined>()
  const [erreurCreation, setErreurCreation] = useState<string | undefined>()
  const [erreurEmailExistantPortefeuille, setErreurEmailExistantPortefeuille] =
    useState<EmailExistantError | undefined>()
  const [compteBeneficiaireExisteDeja, setCompteBeneficiaireExisteDeja] =
    useState<boolean>(false)
  const [rattachementAConfirmer, setRattachementAConfirmer] = useState<
    RattachementAConfirmer | undefined
  >()
  const [rattachementConfirme, setRattachementConfirme] =
    useState<boolean>(false)

  async function rechercherDossier(id: string) {
    clearErreurs()

    const beneficiaire = portefeuille.find((b) => b.idPartenaire === id)
    if (beneficiaire) {
      setErreurEmailExistantPortefeuille({
        email: beneficiaire.email,
        id: beneficiaire.id,
      })
      return
    }

    try {
      const { getDossierJeune } = await import('services/conseiller.service')
      const dossierJeune = await getDossierJeune(id)
      setDossier(dossierJeune)
      setEtape(2)
      etapeRef.current!.focus()
    } catch (error) {
      setEtape(1)
      setErreurDossier(
        (error as Error).message || "Une erreur inconnue s'est produite"
      )
    }
  }

  async function creerCompteJeune(
    beneficiaireData: BeneficiaireMiloFormData,
    options?: OptionsCreationCompteJeuneMilo
  ) {
    const surcharge = options?.surcharge ?? false
    const confirmerRattachement =
      Boolean(options?.confirmerRattachement) || rattachementConfirme

    setErreurCreation(undefined)
    setCompteBeneficiaireExisteDeja(false)
    setRattachementAConfirmer(undefined)
    setRattachementConfirme(false)

    try {
      const { createCompteJeuneMilo } =
        await import('services/conseiller.service')
      const beneficiaireCree = await createCompteJeuneMilo(beneficiaireData, {
        surcharge,
        confirmerRattachement,
      })

      setPortefeuille(
        portefeuille.concat({
          ...beneficiaireCree,
          creationDate: DateTime.now().toISO(),
          estAArchiver: false,
          idPartenaire: dossier?.id,
          email: beneficiaireData.email,
        })
      )
      setAlerte(
        confirmerRattachement
          ? AlerteParam.rattachementBeneficiaire
          : AlerteParam.creationBeneficiaire,
        beneficiaireCree.id
      )
      router.push('/mes-jeunes')
      router.refresh()
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.corps?.code === CODE_JEUNE_SANS_CONSEILLER_A_RATTACHER
      ) {
        setRattachementAConfirmer({
          prenom:
            typeof error.corps.prenom === 'string'
              ? error.corps.prenom
              : beneficiaireData.prenom,
          nom:
            typeof error.corps.nom === 'string'
              ? error.corps.nom
              : beneficiaireData.nom,
        })
      } else if (error instanceof ApiError && error.statusCode === 422) {
        setCompteBeneficiaireExisteDeja(true)
        setRattachementConfirme(confirmerRattachement)
      } else {
        setErreurCreation(
          (error as Error).message || "Une erreur inconnue s'est produite"
        )
      }
    }
  }

  function clearErreurs() {
    setErreurDossier(undefined)
    setErreurCreation(undefined)
    setErreurEmailExistantPortefeuille(undefined)
    setCompteBeneficiaireExisteDeja(false)
    setRattachementAConfirmer(undefined)
    setRattachementConfirme(false)
  }

  useMatomo(
    erreurDossier
      ? 'Création jeune SIMILO – Etape 1 - récuperation du dossier jeune en erreur'
      : 'Création jeune SIMILO – Etape 1 - récuperation du dossier jeune',
    portefeuille.length > 0
  )

  return (
    <>
      {erreurCreation && (
        <FailureAlert
          label={erreurCreation}
          onAcknowledge={() => setErreurCreation(undefined)}
        />
      )}

      {erreurDossier && (
        <FailureAlert
          label={erreurDossier}
          onAcknowledge={() => setErreurDossier(undefined)}
        />
      )}

      {erreurEmailExistantPortefeuille && (
        <FailureAlert
          label={`Le compte associé à cette adresse e-mail ${erreurEmailExistantPortefeuille.email} est déjà présent dans votre portefeuille`}
          onAcknowledge={() => setErreurEmailExistantPortefeuille(undefined)}
        >
          <AlertLink
            href={`/mes-jeunes/${erreurEmailExistantPortefeuille.id}`}
            label='Voir la fiche du bénéficiaire'
            type='warning'
          />
        </FailureAlert>
      )}

      <LabelDeuxEtapes etape={etape} ref={etapeRef} />

      {etape === 1 && (
        <div className='mt-4'>
          <FormulaireRechercheDossier
            onRechercheDossier={rechercherDossier}
            idDossier={dossier?.id ?? dossierMilo}
          />
        </div>
      )}

      {etape === 2 && dossier && (
        <DossierBeneficiaireMilo
          ref={dossierBeneficiaireRef}
          dossier={dossier}
          onCreateCompte={creerCompteJeune}
          erreurMessageCreationCompte={erreurCreation}
          beneficiaireExisteDejaMilo={compteBeneficiaireExisteDeja}
          rattachementAConfirmer={rattachementAConfirmer}
          fonctionnalites={fonctionnalites}
          onRefresh={() => rechercherDossier(dossier.id)}
          onRetour={() => {
            clearErreurs()
            setEtape(1)
            etapeRef.current!.focus()
          }}
          onAnnulationCreerCompte={() => {
            setCompteBeneficiaireExisteDeja(false)
            setRattachementConfirme(false)
            dossierBeneficiaireRef.current!.focusRetour()
          }}
          onAnnulationRattachement={() => {
            setRattachementAConfirmer(undefined)
            dossierBeneficiaireRef.current!.focusRetour()
          }}
        />
      )}
    </>
  )
}

export default withTransaction(
  CreationBeneficiaireMiloPage.name,
  'page'
)(CreationBeneficiaireMiloPage)
