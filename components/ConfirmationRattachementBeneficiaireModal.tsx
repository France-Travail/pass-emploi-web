import { useRef } from 'react'

import Modal, { ModalHandles } from 'components/Modal'
import Button, { ButtonStyle } from 'components/ui/Button/Button'
import { IllustrationName } from 'components/ui/IllustrationComponent'

interface ConfirmationRattachementBeneficiaireModalProps {
  prenom: string
  nom: string
  email: string
  onConfirmation: () => void
  onClose: () => void
}

export default function ConfirmationRattachementBeneficiaireModal({
  prenom,
  nom,
  email,
  onConfirmation,
  onClose,
}: ConfirmationRattachementBeneficiaireModalProps) {
  const modalRef = useRef<ModalHandles>(null)

  return (
    <Modal
      ref={modalRef}
      title={`${prenom} ${nom} utilise déjà l’application sans conseiller`}
      titleIllustration={IllustrationName.Info}
      onClose={onClose}
    >
      <div className='px-11 text-base-regular text-content-color'>
        <p>
          Son compte va vous être associé : il recevra un e-mail pour activer
          son compte Mission Locale.
        </p>
        <p className='mt-5 text-base-bold'>
          Vérifiez son adresse e-mail avec lui avant de confirmer : {email}
        </p>
        <p className='mt-5'>
          Si l’adresse est erronée, annulez, corrigez-la sur son profil i-milo
          puis saisissez à nouveau son numéro de dossier.
        </p>
      </div>

      <div className='mt-14 flex gap-2 justify-center'>
        <Button
          type='button'
          style={ButtonStyle.SECONDARY}
          onClick={(e) => modalRef.current!.closeModal(e)}
        >
          Annuler
        </Button>
        <Button
          type='button'
          style={ButtonStyle.PRIMARY}
          onClick={onConfirmation}
        >
          Confirmer le rattachement
        </Button>
      </div>
    </Modal>
  )
}
