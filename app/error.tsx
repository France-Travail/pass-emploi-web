'use client'

import PageErreur from 'components/layouts/PageErreur'

// Erreurs hors sidebar : layout de l'espace connecté (session, conseiller, portefeuille),
// pages plein écran et pages publiques.
export default function Erreur(
  props: Readonly<{ error: unknown; retry: () => void }>
) {
  return <PageErreur {...props} />
}
