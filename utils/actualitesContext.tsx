'use client'

import parse, {
  DOMNode,
  domToReact,
  Element,
  HTMLReactParserOptions,
} from 'html-react-parser'
import { DateTime } from 'luxon'
import { usePathname } from 'next/navigation'
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react'

import IconComponent, { IconName } from 'components/ui/IconComponent'
import { Article } from 'interfaces/actualites'
import { getActualites } from 'services/actualites.service'
import { useConseiller } from 'utils/conseiller/conseillerContext'
import { minutesEntreDeuxDates } from 'utils/date'

const ActualitesContext = createContext<Article[] | undefined>(undefined)

const DEFAULT_FREQUENCE = 15

export function ActualitesProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [conseiller] = useConseiller()

  const envVar =
    process.env.NEXT_PUBLIC_WORDPRESS_ACTUS_FREQUENCE_UPDATE_MN ?? ''
  const envVal = Number.parseInt(envVar, 10)
  const frequenceUpdateEnMn = envVal > 0 ? envVal : DEFAULT_FREQUENCE
  const [lastUpdate, setLastUpdate] = useState<DateTime>()
  const [actualites, setActualites] = useState<Article[] | undefined>()

  useEffect(() => {
    if (
      lastUpdate &&
      minutesEntreDeuxDates(DateTime.now(), lastUpdate) < frequenceUpdateEnMn
    )
      return

    getActualites(conseiller.structure).then((actualitesRaw) => {
      setActualites(
        actualitesRaw?.map((article) => ({
          ...article,
          titre: parse(article.titre),
          contenu: parse(
            supprimerParagraphesVides(article.contenu),
            optionsParserActualites
          ),
        }))
      )
      setLastUpdate(DateTime.now())
    })
  }, [pathname])

  return (
    <ActualitesContext.Provider value={actualites}>
      {children}
    </ActualitesContext.Provider>
  )
}

export function useActualites(): Article[] | undefined {
  return useContext(ActualitesContext)
}

function supprimerParagraphesVides(str: string): string {
  return str.replace(/(<p>\s*<\/p>)|(<p\s*\/>)/g, '')
}

const optionsParserActualites: HTMLReactParserOptions = {
  replace: (domNode) => {
    if (!(domNode instanceof Element) || domNode.name !== 'a') return
    if (!domNode.attribs.href) return

    return (
      <a
        href={domNode.attribs.href}
        target='_blank'
        rel='noreferrer noopener'
        className='inline-flex items-center whitespace-nowrap underline'
      >
        {domToReact(domNode.children as DOMNode[], optionsParserActualites)}
        <span className='sr-only'> (nouvelle fenêtre)</span>
        <IconComponent
          name={IconName.OpenInNew}
          aria-hidden={true}
          focusable={false}
          className='ml-1 w-3 h-3 fill-current'
        />
      </a>
    )
  },
}
