import { ReactNode } from 'react'

export type ActualitesRaw = Array<{
  id: number
  titre: string
  etiquettes: EtiquetteArticle[]
  contenu: string
  dateDerniereModification: string
}>

export type ArticleCouleur = 'primary' | 'warning'
export type Article = {
  id: number
  titre: ReactNode
  etiquettes: EtiquetteArticle[]
  contenu: ReactNode
  dateDerniereModification: string
}

export type ArticleJson = {
  id: number
  modified: string
  title: {
    rendered: string
  }
  tags: number[]
  content: {
    rendered: string
  }
  sticky: boolean
}

export type TagJson = {
  id: number
  name: string
  description: string
}

export type EtiquetteArticle = {
  id: number
  nom: string
  couleur?: ArticleCouleur
}
