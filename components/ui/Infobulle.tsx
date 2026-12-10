import React, { ReactNode, useEffect, useState } from 'react'

import IconComponent, { IconName } from 'components/ui/IconComponent'

type InfobulleProps = {
  id: string
  label: string
  children: ReactNode
}

// Visible au survol, au focus et au clic (tactile), refermable avec Échap.
// Le texte reste dans le DOM quand l'infobulle est masquée, pour que d'autres
// éléments puissent le référencer par son id via aria-describedby.
export default function Infobulle({ id, label, children }: InfobulleProps) {
  const [visible, setVisible] = useState<boolean>(false)

  useEffect(() => {
    if (!visible) return

    function fermerSurEchap(event: KeyboardEvent) {
      if (event.key === 'Escape') setVisible(false)
    }
    document.addEventListener('keydown', fermerSurEchap)
    return () => document.removeEventListener('keydown', fermerSurEchap)
  }, [visible])

  return (
    <span
      className='relative inline-flex'
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <button
        type='button'
        aria-label={label}
        aria-describedby={id}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        onClick={() => setVisible(!visible)}
        className='inline-flex items-center rounded-full fill-primary hover:fill-primary-darken'
      >
        <IconComponent
          name={IconName.Info}
          aria-hidden={true}
          focusable={false}
          className='w-4 h-4'
        />
      </button>

      <span
        role='tooltip'
        id={id}
        hidden={!visible}
        className='absolute left-full top-1/2 -translate-y-1/2 ml-2 z-30 w-64 bg-white rounded-base shadow-base p-4 text-s-regular text-content-color'
      >
        {children}
      </span>
    </span>
  )
}
