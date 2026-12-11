import React, { useId } from 'react'

import Button, { ButtonStyle } from 'components/ui/Button/Button'
import IconComponent, { IconName } from 'components/ui/IconComponent'
import Infobulle from 'components/ui/Infobulle'
import { AlerteParam } from 'referentiel/alerteParam'
import { useAlerte } from 'utils/alerteContext'
import { trackEvent } from 'utils/analytics/matomo'
import { useConseiller } from 'utils/conseiller/conseillerContext'
import useRenvoiEmailActivation from 'utils/hooks/useRenvoiEmailActivation'

export default function BoutonRenvoiEmailActivation({
  idBeneficiaire,
}: {
  idBeneficiaire: string
}) {
  const [conseiller] = useConseiller()
  const [_, setAlerte] = useAlerte()
  const { renvoyer, isLoading, isDisabled, erreur } = useRenvoiEmailActivation(
    conseiller.id,
    idBeneficiaire
  )
  const idInfobulle = useId()

  async function renvoyerEmailActivation() {
    trackEvent({
      structure: conseiller.structure,
      categorie: 'fiche jeune',
      action: 'renvoi email activation',
      nom: 'compte activé',
      aDesBeneficiaires: true,
    })
    if (await renvoyer()) setAlerte(AlerteParam.renvoiEmailActivation)
  }

  return (
    <div className='mt-4'>
      <div className='flex items-center gap-2'>
        <Button
          style={ButtonStyle.SECONDARY}
          onClick={renvoyerEmailActivation}
          describedBy={idInfobulle}
          isLoading={isLoading}
          disabled={isDisabled}
        >
          <IconComponent
            name={IconName.Send}
            aria-hidden={true}
            focusable={false}
            className='inline-block w-4 h-4 fill-current mr-2'
          />
          Renvoyer l’email d’activation
        </Button>

        <Infobulle
          id={idInfobulle}
          label='À propos du renvoi de l’email d’activation'
        >
          Si votre jeune n’a pas reçu l’email d’activation ou si le lien a
          expiré (il n’est valable que 24 h), vous pouvez le lui renvoyer, afin
          qu’il définisse son mot de passe.
        </Infobulle>
      </div>

      {isDisabled && (
        <p className='w-0 min-w-full text-warning mt-2 text-s-regular'>
          Le dernier renvoi date de moins de 24h.
        </p>
      )}

      {erreur && (
        <p className='w-0 min-w-full text-warning mt-2 text-s-regular'>
          Une erreur est survenue lors du renvoi d’email d’activation. Veuillez
          réessayer ultérieurement.
        </p>
      )}
    </div>
  )
}
