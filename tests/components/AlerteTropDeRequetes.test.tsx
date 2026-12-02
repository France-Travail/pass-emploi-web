import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

import AlerteTropDeRequetes from 'components/layouts/AlerteTropDeRequetes'
import { signalerTropDeRequetes } from 'utils/tropDeRequetes'

describe('AlerteTropDeRequetes', () => {
  it('n’affiche rien sans refus', () => {
    // When
    render(<AlerteTropDeRequetes />)

    // Then
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('affiche le délai quand une requête est refusée', () => {
    // Given
    render(<AlerteTropDeRequetes />)

    // When
    act(() => signalerTropDeRequetes(30))

    // Then
    expect(
      screen.getByRole('alert', {
        name: 'Une erreur est survenue suite à de nombreuses requêtes',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Veuillez réessayer dans 30 secondes.')
    ).toBeInTheDocument()
  })

  it('se ferme au clic', async () => {
    // Given
    render(<AlerteTropDeRequetes />)
    act(() => signalerTropDeRequetes(undefined))

    // When
    await userEvent.click(screen.getByRole('button', { name: "J'ai compris" }))

    // Then
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('disparaît une fois le délai écoulé', () => {
    // Given
    jest.useFakeTimers()
    render(<AlerteTropDeRequetes />)
    act(() => signalerTropDeRequetes(30))

    // When
    act(() => jest.advanceTimersByTime(30_000))

    // Then
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    jest.useRealTimers()
  })
})
