import { useEffect, useState } from 'react'

import { ApiError } from 'utils/httpClient'
import {
  peutRenvoyerEmailActivation,
  stockeRenvoiEmail,
} from 'utils/renvoiEmailActivation'

export default function useRenvoiEmailActivation(
  idConseiller: string,
  idBeneficiaire: string
): {
  renvoyer: () => Promise<boolean>
  isLoading: boolean
  isDisabled: boolean
  erreur: string | undefined
} {
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isDisabled, setIsDisabled] = useState<boolean>(false)
  const [erreur, setErreur] = useState<string | undefined>()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lit le localStorage, absent au rendu serveur : le lire au rendu casserait l'hydratation
    setIsDisabled(!peutRenvoyerEmailActivation(idBeneficiaire))
  }, [idBeneficiaire])

  async function renvoyer(): Promise<boolean> {
    setErreur(undefined)
    setIsLoading(true)
    try {
      const { renvoyerEmailActivation } =
        await import('services/beneficiaires.service')
      await renvoyerEmailActivation(idConseiller, idBeneficiaire)

      stockeRenvoiEmail(idBeneficiaire)
      setIsDisabled(true)
      return true
    } catch (e) {
      console.error(e)
      setErreur(messageErreurRenvoi(e))
      return false
    } finally {
      setIsLoading(false)
    }
  }

  return { renvoyer, isLoading, isDisabled, erreur }
}

function messageErreurRenvoi(erreur: unknown): string {
  if (erreur instanceof ApiError && erreur.statusCode === 404)
    return 'Aucun compte n’existe pour cette adresse e-mail. Veuillez vérifier les informations ou recréer le compte.'
  if (erreur instanceof ApiError && erreur.statusCode === 403)
    return 'Vous n’avez pas le droit d’effectuer cette action.'
  return 'Une erreur est survenue lors du renvoi d’email d’activation. Veuillez réessayer ultérieurement.'
}
