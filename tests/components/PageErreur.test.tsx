import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

import PageErreur from 'components/layouts/PageErreur'
import { digestTropDeRequetes } from 'utils/tropDeRequetes'

describe('PageErreur', () => {
  it('affiche le délai d’un refus du rate limit, transmis par le digest', () => {
    // Given
    const erreurServeurMasquee = Object.assign(new Error('masqué en prod'), {
      digest: digestTropDeRequetes(120),
    })

    // When
    render(<PageErreur error={erreurServeurMasquee} retry={jest.fn()} />)

    // Then
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Une erreur est survenue suite à de nombreuses requêtes',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Veuillez réessayer dans 2 minutes.')
    ).toBeInTheDocument()
  })

  it('affiche un message générique en français pour les autres erreurs', () => {
    // When
    render(
      <PageErreur
        error={Object.assign(new Error('boom'), { digest: '1234567' })}
        retry={jest.fn()}
      />
    )

    // Then
    expect(
      screen.getByRole('heading', { level: 1, name: 'Une erreur est survenue' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'La page n’a pas pu être chargée. Réessayez dans quelques instants.'
      )
    ).toBeInTheDocument()
    expect(screen.queryByText('boom')).not.toBeInTheDocument()
  })

  it('recharge la page au clic sur Réessayer', async () => {
    // Given
    const retry = jest.fn()
    render(<PageErreur error={new Error('boom')} retry={retry} />)

    // When
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    // Then
    expect(retry).toHaveBeenCalled()
  })
})
