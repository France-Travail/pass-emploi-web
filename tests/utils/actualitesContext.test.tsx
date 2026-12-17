import { act, render, screen } from '@testing-library/react'

import { desActualitesRaw } from 'fixtures/actualites'
import { unConseiller } from 'fixtures/conseiller'
import { getActualites } from 'services/actualites.service'
import { ActualitesProvider, useActualites } from 'utils/actualitesContext'
import { ConseillerProvider } from 'utils/conseiller/conseillerContext'

jest.mock('services/actualites.service')
describe('ActualitesProvider', () => {
  const conseiller = unConseiller()

  beforeEach(async () => {
    ;(getActualites as jest.Mock).mockResolvedValue(desActualitesRaw())
    await act(async () =>
      render(
        <ConseillerProvider conseiller={conseiller}>
          <ActualitesProvider>
            <FakeActualiteContainer />
          </ActualitesProvider>
        </ConseillerProvider>
      )
    )
  })

  it('recupère les actualités, transforme les liens et supprime les paragraphes vides', () => {
    // Then
    expect(getActualites).toHaveBeenCalledWith(conseiller.structure)
    expect(screen.getAllByRole('paragraph')).toHaveLength(1)
    expect(screen.getByRole('paragraph')).toHaveTextContent(
      'Rdv demain aux nouveaux locaux de la Fabrique'
    )
    const lienExterne = screen.getByRole('link', {
      name: 'Vous êtes perdu ? (nouvelle fenêtre)',
    })
    expect(lienExterne).toHaveAttribute('href', 'perdu.com')
    expect(lienExterne).toHaveAttribute('target', '_blank')
    expect(lienExterne).toHaveAttribute('rel', 'noreferrer noopener')
  })
})

describe('ActualitesProvider avec un libellé de lien piégé', () => {
  it('n’en tire aucun attribut sur le lien', async () => {
    // Given
    const conseiller = unConseiller()
    ;(getActualites as jest.Mock).mockResolvedValue([
      {
        ...desActualitesRaw()[0],
        contenu:
          "<a href=\"https://perdu.com\">x' tabindex='0' autofocus='</a>",
      },
    ])

    // When
    await act(async () =>
      render(
        <ConseillerProvider conseiller={conseiller}>
          <ActualitesProvider>
            <FakeActualiteContainer />
          </ActualitesProvider>
        </ConseillerProvider>
      )
    )

    // Then
    const lien = screen.getByRole('link')
    expect(lien).not.toHaveAttribute('tabindex')
    expect(lien).not.toHaveAttribute('autofocus')
    expect(lien).toHaveTextContent(
      "x' tabindex='0' autofocus=' (nouvelle fenêtre)"
    )
  })
})

function FakeActualiteContainer() {
  const actualites = useActualites()
  return actualites?.[0].contenu
}
