import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

import Infobulle from 'components/ui/Infobulle'

describe('<Infobulle />', () => {
  beforeEach(() => {
    render(
      <Infobulle id='infobulle-test' label='Plus d’informations'>
        Texte de l’infobulle
      </Infobulle>
    )
  })

  it('est masquée par défaut', () => {
    // Then
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('s’affiche au clic (survol, focus puis clic)', async () => {
    // When
    await userEvent.click(
      screen.getByRole('button', { name: 'Plus d’informations' })
    )

    // Then
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Texte de l’infobulle'
    )
  })

  it('reste affichée au clic si elle l’est déjà', async () => {
    // Given
    const bouton = screen.getByRole('button', { name: 'Plus d’informations' })
    await userEvent.click(bouton)

    // When
    await userEvent.click(bouton)

    // Then
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
  })

  it('se referme avec Échap', async () => {
    // Given
    await userEvent.click(
      screen.getByRole('button', { name: 'Plus d’informations' })
    )

    // When
    await userEvent.keyboard('{Escape}')

    // Then
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
