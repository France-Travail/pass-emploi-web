import { screen } from '@testing-library/react'
import React from 'react'

import { LienPieceJointe } from 'components/chat/LienPieceJointe'
import renderWithContexts from 'tests/renderWithContexts'

describe('<LienPieceJointe />', () => {
  it('surligne la partie du nom de fichier qui correspond à la recherche', async () => {
    // When
    await renderWithContexts(
      <LienPieceJointe
        infoFichier={{ id: 'id-pj', nom: 'toto.jpg', statut: 'valide' }}
        isSentByConseiller={false}
        highlight={{ match: [0, 3], key: 'piecesJointes.nom' }}
      />
    )

    // Then
    expect(screen.getByText('toto', { selector: 'mark' })).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveTextContent(
      'Télécharger la pièce jointe toto.jpg'
    )
  })

  it('n’interprète pas le HTML contenu dans le nom de fichier', async () => {
    // Given
    const nomPiege = '<iframe srcdoc="<p>xss</p>"></iframe>rapport.pdf'

    // When
    const { container } = await renderWithContexts(
      <LienPieceJointe
        infoFichier={{ id: 'id-pj', nom: nomPiege, statut: 'valide' }}
        isSentByConseiller={false}
        highlight={{ match: [0, 5], key: 'piecesJointes.nom' }}
      />
    )

    // Then
    expect(container.querySelector('iframe')).not.toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveTextContent(nomPiege)
    expect(screen.getByText('<ifram', { selector: 'mark' })).toBeInTheDocument()
  })
})
