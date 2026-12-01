'use client'

import { useEffect, useState } from 'react'

import FailureAlert from 'components/ui/Notifications/FailureAlert'
import {
  ecouterTropDeRequetes,
  messageTropDeRequetes,
} from 'utils/tropDeRequetes'

type Refus = { delaiSecondes?: number }

// Affiche, au-dessus de la page, les 429 reçus côté navigateur (formulaires, actions) :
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
    <div className='fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(640px,calc(100vw-2rem))]'>
      <FailureAlert
        label={messageTropDeRequetes(refus.delaiSecondes)}
        onAcknowledge={() => setRefus(undefined)}
        className='mb-0 shadow-m'
      />
    </div>
  )
}
