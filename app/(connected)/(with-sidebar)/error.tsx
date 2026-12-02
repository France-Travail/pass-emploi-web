'use client'

import PageErreur from 'components/layouts/PageErreur'

export default function ErreurAvecSidebar(
  props: Readonly<{ error: unknown; retry: () => void }>
) {
  return <PageErreur {...props} />
}
