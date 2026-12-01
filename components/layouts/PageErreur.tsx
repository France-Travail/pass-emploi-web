'use client'

import ErrorPageLayout from 'components/layouts/ErrorPageLayout'
import Button from 'components/ui/Button/Button'
import IllustrationComponent, {
  IllustrationName,
} from 'components/ui/IllustrationComponent'
import { lireTropDeRequetes, messageTropDeRequetes } from 'utils/tropDeRequetes'

type PageErreurProps = {
  error: unknown
  retry: () => void
}

export default function PageErreur({
  error,
  retry,
}: Readonly<PageErreurProps>) {
  const tropDeRequetes = lireTropDeRequetes(error)
  const titre = tropDeRequetes ? 'Trop de requêtes' : 'Une erreur est survenue'
  const message = tropDeRequetes
    ? messageTropDeRequetes(tropDeRequetes.delaiSecondes)
    : 'La page n’a pas pu être chargée. Réessayez dans quelques instants.'

  return (
    <ErrorPageLayout title={titre} ariaLabelledBy='titre-page-erreur'>
      <IllustrationComponent
        name={
          tropDeRequetes ? IllustrationName.Sablier : IllustrationName.Error
        }
        aria-hidden={true}
        focusable={false}
        className='mx-auto w-[180px] h-[180px] fill-primary [--secondary-fill:var(--color-primary-lighten)]'
      />
      <h1
        id='titre-page-erreur'
        className='text-m-bold text-primary text-center mt-6 mb-4'
      >
        {titre}
      </h1>
      <p className='text-s text-center'>{message}</p>
      <Button onClick={retry} className='mx-auto mt-8'>
        Réessayer
      </Button>
    </ErrorPageLayout>
  )
}
