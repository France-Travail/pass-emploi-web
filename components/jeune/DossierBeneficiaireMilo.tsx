import React, {
  ForwardedRef,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'

import ConfirmationActivationCompteurModal from 'components/ConfirmationActivationCompteurModal'
import ConfirmationRattachementBeneficiaireModal from 'components/ConfirmationRattachementBeneficiaireModal'
import CreationBeneficiaireErreurModal from 'components/CreationBeneficiaireErreurModal'
import Button, { ButtonStyle } from 'components/ui/Button/Button'
import InputError from 'components/ui/Form/InputError'
import { Switch } from 'components/ui/Form/Switch'
import IconComponent, { IconName } from 'components/ui/IconComponent'
import InformationMessage from 'components/ui/Notifications/InformationMessage'
import {
  Dispositif,
  DispositifMilo,
  DossierMilo,
} from 'interfaces/beneficiaire'
import { BeneficiaireMiloFormData } from 'interfaces/json/beneficiaire'
import { OptionsCreationCompteJeuneMilo } from 'services/conseiller.service'
import useMatomo from 'utils/analytics/useMatomo'
import { usePortefeuille } from 'utils/portefeuilleContext'

interface DossierBeneficiaireMiloProps {
  dossier: DossierMilo
  onCreateCompte: (
    data: BeneficiaireMiloFormData,
    options?: OptionsCreationCompteJeuneMilo
  ) => Promise<void>
  onRefresh: () => void
  onRetour: () => void
  onAnnulationCreerCompte: () => void
  onAnnulationRattachement: () => void
  erreurMessageCreationCompte?: string
  beneficiaireExisteDejaMilo: boolean
  rattachementAConfirmer?: { prenom: string; nom: string }
  fonctionnalites?: string[]
}

function DossierBeneficiaireMilo(
  {
    dossier,
    onCreateCompte,
    erreurMessageCreationCompte,
    onRefresh,
    onRetour,
    onAnnulationCreerCompte,
    onAnnulationRattachement,
    beneficiaireExisteDejaMilo,
    rattachementAConfirmer,
  }: DossierBeneficiaireMiloProps,
  ref: ForwardedRef<{ focusRetour: () => void }>
) {
  const [portefeuille] = usePortefeuille()

  const [dispositif, setDispositif] = useState<DispositifMilo>()
  const [erreurDispositif, setErreurDispositif] = useState<string>()
  const [creationEnCours, setCreationEnCours] = useState<boolean>(false)
  const [peutVoirLeCompteurDesHeures, setPeutVoirLeCompteurDesHeures] =
    useState<boolean>(false)
  const [afficherModalActivationCompteur, setAfficherModalActivationCompteur] =
    useState<boolean>(false)

  const retourButtonRef = useRef<HTMLButtonElement>(null)
  useImperativeHandle(ref, () => ({
    focusRetour: () => retourButtonRef.current!.focus(),
  }))

  let tracking: string
  if (erreurMessageCreationCompte || beneficiaireExisteDejaMilo) {
    tracking =
      'Création jeune SIMILO – Etape 2 - information du dossier jeune - création de compte en erreur'
  } else if (dossier.email) {
    tracking =
      'Création jeune SIMILO - Étape 2 - information du dossier jeune avec email'
  } else {
    tracking =
      'Création jeune SIMILO - Étape 2 - information du dossier jeune sans email'
  }
  const aDesBeneficiaires = portefeuille.length > 0

  function choisirDispositif(dispositifChoisi: DispositifMilo) {
    setErreurDispositif(undefined)
    setDispositif(dispositifChoisi)
    if (dispositifChoisi !== Dispositif.CEJ) {
      setPeutVoirLeCompteurDesHeures(false)
      setAfficherModalActivationCompteur(false)
    }
  }

  async function addBeneficiaire(options?: OptionsCreationCompteJeuneMilo) {
    if (!dispositif) {
      setErreurDispositif('Veuillez choisir un dispositif.')
      return
    }

    if (!creationEnCours) {
      const newBeneficiaire: BeneficiaireMiloFormData = {
        idDossier: dossier.id,
        nom: dossier.nom,
        prenom: dossier.prenom,
        dispositif: dispositif,
        email: dossier.email!,
        peutVoirLeCompteurDesHeures: peutVoirLeCompteurDesHeures,
      }

      setCreationEnCours(true)
      onCreateCompte(newBeneficiaire, options).finally(() => {
        setCreationEnCours(false)
      })
    }
  }

  useMatomo(tracking, aDesBeneficiaires)

  return (
    <>
      <div className='mt-6 border border-primary-lighten rounded-base p-4'>
        <h2 className='text-m-bold text-grey-800 mb-4'>Informations</h2>
        <dl>
          <div className='flex items-center mb-1 gap-1'>
            <dt className='text-base-regular'>Prénom :</dt>
            <dd className='text-base-medium'> {dossier.prenom}</dd>
          </div>

          <div className='flex items-center mb-1 gap-1'>
            <dt className='text-base-regular'>Nom :</dt>
            <dd className='text-base-medium'> {dossier.nom}</dd>
          </div>

          <div className='flex items-center mb-1 gap-1'>
            <dt className='text-base-regular'>Date de naissance :</dt>
            <dd className='text-base-medium'> {dossier.dateDeNaissance}</dd>
          </div>

          <div className='flex items-center mb-1 gap-1'>
            <dt className='text-base-regular'>Code postal :</dt>
            <dd className='text-base-medium'> {dossier.codePostal}</dd>
          </div>

          <div className='flex items-center mb-1 gap-1'>
            <dt
              className={
                dossier.email
                  ? 'text-base-regular'
                  : 'text-base-regular text-warning'
              }
            >
              E-mail :
            </dt>
            <dd className='text-base-medium'>{dossier.email || ''}</dd>
          </div>
        </dl>
      </div>

      <form className='mt-6 border border-primary-lighten rounded-base p-4'>
        <h2 className='text-m-bold text-grey-800 mb-4'>Dispositif</h2>
        <fieldset>
          {erreurDispositif && (
            <InputError id='dispositif--error' ref={(e) => e?.focus()}>
              {erreurDispositif}
            </InputError>
          )}

          <legend className='mb-4 text-base-bold'>
            Sélectionner le dispositif (champ obligatoire)
          </legend>

          <label htmlFor='dispositif-cej' className='block py-2'>
            <input
              type='radio'
              name='dispositif'
              id='dispositif-cej'
              className='mr-2'
              onClick={() => choisirDispositif(Dispositif.CEJ)}
            />
            {''}
            Contrat d’Engagement Jeune (CEJ)
          </label>
          <label htmlFor='dispositif-pacea' className='block py-2'>
            <input
              type='radio'
              name='dispositif'
              id='dispositif-pacea'
              className='mr-2'
              onClick={() => choisirDispositif(Dispositif.PACEA)}
            />
            {''}
            Parcours contractualisé d’accompagnement vers l’emploi et
            l’autonomie (PACEA)
          </label>
          <label htmlFor='dispositif-autre' className='block py-2'>
            <input
              type='radio'
              name='dispositif'
              id='dispositif-autre'
              className='mr-2'
              onClick={() => choisirDispositif(Dispositif.AUTRE)}
            />
            Autre
          </label>
        </fieldset>
      </form>

      {dispositif === Dispositif.CEJ && (
        <div className='mt-6 border border-primary-lighten rounded-base p-4'>
          <h2 className='text-m-bold text-grey-800 mb-4'>
            Compteurs des heures
          </h2>
          <div className='flex items-center gap-8'>
            <label htmlFor={'afficher-compteur-heures'}>
              Afficher le compteur à votre bénéficiaire
            </label>
            <Switch
              id='afficher-compteur-heures'
              checked={peutVoirLeCompteurDesHeures}
              ariaLabel='Afficher le compteur à votre bénéficiaire'
              onChange={(e) => {
                const switchActif = e.target.checked
                if (switchActif) setAfficherModalActivationCompteur(true)
                else setPeutVoirLeCompteurDesHeures(false)
              }}
            />
          </div>
        </div>
      )}

      {!dossier.email && (
        <>
          <p className='text-base-bold text-warning mb-2'>
            L&apos;e-mail du bénéficiaire n&apos;est peut-être pas renseigné
          </p>
          <ol className='text-base-regular text-warning'>
            <li className='mb-3.5'>
              1. Renseignez l&apos;e-mail du bénéficiaire sur son profil i-milo
            </li>
            <li className='mb-3.5'>
              2. Rafraîchissez ensuite cette page ou saisissez à nouveau le
              numéro de dossier du bénéficiaire pour créer le compte application
              CEJ
            </li>
          </ol>
        </>
      )}

      {dossier.email && (
        <div className='mt-4'>
          <InformationMessage label='Ce bénéficiaire recevra un lien d’activation valable 24h.'>
            <p>
              Passé ce délai, il sera nécessaire d’utiliser l’option : mot de
              passe oublié.
            </p>
          </InformationMessage>
        </div>
      )}

      <div className='flex items-center gap-4 mt-10'>
        <Button
          style={ButtonStyle.TERTIARY}
          onClick={onRetour}
          ref={retourButtonRef}
        >
          <IconComponent
            name={IconName.ArrowBackward}
            className='mr-2.5 w-3 h-3'
            role='img'
            focusable={false}
            aria-label="Retour Création d'un compte bénéficiaire étape 1"
          />
          Retour
        </Button>

        {dossier.email && (
          <Button
            id='creation-button'
            type='button'
            onClick={() => addBeneficiaire()}
            isLoading={creationEnCours}
            disabled={Boolean(
              erreurMessageCreationCompte ||
              beneficiaireExisteDejaMilo ||
              rattachementAConfirmer
            )}
            describedBy={erreurMessageCreationCompte}
          >
            Créer le compte
          </Button>
        )}

        {!dossier.email && (
          <Button type='button' onClick={onRefresh}>
            <IconComponent
              name={IconName.Refresh}
              className='w-4 h-4 mr-2.5'
              aria-hidden={true}
              focusable={false}
            />
            Rafraîchir le compte
          </Button>
        )}
      </div>

      {afficherModalActivationCompteur && (
        <ConfirmationActivationCompteurModal
          onClose={() => setAfficherModalActivationCompteur(false)}
          onConfirmation={() => {
            setPeutVoirLeCompteurDesHeures(true)
            setAfficherModalActivationCompteur(false)
          }}
        />
      )}

      {rattachementAConfirmer && (
        <ConfirmationRattachementBeneficiaireModal
          prenom={rattachementAConfirmer.prenom}
          nom={rattachementAConfirmer.nom}
          email={dossier.email!}
          onClose={onAnnulationRattachement}
          onConfirmation={() => {
            addBeneficiaire({ confirmerRattachement: true })
          }}
        />
      )}

      {beneficiaireExisteDejaMilo && (
        <CreationBeneficiaireErreurModal
          adresseMailBeneficiaire={dossier.email!}
          onClose={onAnnulationCreerCompte}
          onConfirmation={() => {
            addBeneficiaire({ surcharge: true })
          }}
        />
      )}
    </>
  )
}

export default forwardRef(DossierBeneficiaireMilo)
