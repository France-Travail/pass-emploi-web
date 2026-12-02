'use client'

import { useEffect, useState } from 'react'

import FailureAlert from 'components/ui/Notifications/FailureAlert'
import {
  ecouterTropDeRequetes,
  messageTropDeRequetes,
} from 'utils/tropDeRequetes'

type Refus = { delaiSecondes?: number }

// Affiche, en haut du contenu, les 429 reçus côté navigateur (formulaires, actions) :
// ils n'atteignent aucun error.tsx et les formulaires n'affichent qu'un message générique.
export default function AlerteTropDeRequetes() {
  const [refus, setRefus] = useState<Refus | undefined>()

  useEffect(
    () => ecouterTropDeRequetes((delaiSecondes) => setRefus({ delaiSecondes })),
    []
  )

  useEffect(() => {
    if (!refus?.delaiSecondes) return
    const timer = setTimeout(
      () => setRefus(undefined),
      refus.delaiSecondes * 1000
    )
    return () => clearTimeout(timer)
  }, [refus])

  if (!refus) return null

  return (
    <FailureAlert
      label={messageTropDeRequetes(refus.delaiSecondes)}
      onAcknowledge={() => setRefus(undefined)}
    />
  )
}
