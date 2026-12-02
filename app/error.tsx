'use client'

import PageErreur from 'components/layouts/PageErreur'

// Erreurs hors sidebar : layout de l'espace connecté (session, conseiller, portefeuille),
// pages plein écran et pages publiques.
export default function Erreur(
  props: Readonly<{ error: unknown; retry: () => void }>
) {
  // body est en position fixed : sans largeur explicite, la page se colle à gauche.
  return (
    <div className='w-screen'>
      <PageErreur {...props} />
    </div>
  )
}
