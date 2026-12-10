import { useEffect, useState } from 'react'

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
  erreur: boolean
} {
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isDisabled, setIsDisabled] = useState<boolean>(false)
  const [erreur, setErreur] = useState<boolean>(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lit le localStorage, absent au rendu serveur : le lire au rendu casserait l'hydratation
    setIsDisabled(!peutRenvoyerEmailActivation(idBeneficiaire))
  }, [idBeneficiaire])

  async function renvoyer(): Promise<boolean> {
    setErreur(false)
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
      setErreur(true)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  return { renvoyer, isLoading, isDisabled, erreur }
}
