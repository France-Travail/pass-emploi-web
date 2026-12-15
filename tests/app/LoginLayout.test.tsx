import { act, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSession } from 'next-auth/react'
import React from 'react'

import LayoutLoginClient from 'app/(connexion)/login/LayoutLoginClient'
import { MODAL_ROOT_ID } from 'components/globals'

jest.mock('utils/auth/auth', () => ({ signin: jest.fn() }))

describe('LoginLayout client side', () => {
  let container: HTMLElement
  let routerReplace: () => void
  beforeEach(async () => {
    ;(useSearchParams as jest.Mock).mockReturnValue({
      get: (param: string) => param,
      has: () => true,
    })

    routerReplace = jest.fn()
    ;(useRouter as jest.Mock).mockReturnValue({ replace: routerReplace })
  })

  describe('render', () => {
    beforeEach(async () => {
      jest.useFakeTimers()
      ;(getSession as jest.Mock).mockResolvedValue(null)
      await act(async () => {
        ;({ container } = render(
          <LayoutLoginClient>
            <p></p>
          </LayoutLoginClient>
        ))
      })
      await act(async () => {
        jest.runAllTimers()
      })
      jest.useRealTimers()
    })

    it('a11y', async () => {
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it("n'affiche pas de modale d'onboarding mobile", () => {
      // Then
      expect(() =>
        screen.getByText("Bienvenue sur l'espace mobile du conseiller")
      ).toThrow()
    })
  })

  describe("quand l'utilisateur est déjà connecté", () => {
    async function afficherLogin(redirectUrl?: string) {
      ;(useSearchParams as jest.Mock).mockReturnValue({
        get: (param: string) => (param === 'redirectUrl' ? redirectUrl : null),
        has: () => false,
      })
      ;(getSession as jest.Mock).mockResolvedValue('session')

      jest.useFakeTimers()
      await act(async () => {
        render(
          <LayoutLoginClient>
            <p></p>
          </LayoutLoginClient>
        )
      })
      await act(async () => {
        jest.runAllTimers()
      })
      jest.useRealTimers()
    }

    it('redirige la page à laquelle il voulait accéder', async () => {
      // When
      await afficherLogin('/agenda')

      // Then
      expect(routerReplace).toHaveBeenCalledWith('/agenda')
    })

    it.each([
      ['une adresse d’un autre site', 'https://site-externe.fr/agenda'],
      ['une adresse sans protocole', '//site-externe.fr'],
      ['une adresse avec antislash', '/\\site-externe.fr'],
      ['une adresse avec tabulation', '/\t/site-externe.fr'],
    ])(
      'ne le redirige pas vers %s mais vers l’accueil',
      async (_description, redirectUrl) => {
        // When
        await afficherLogin(redirectUrl)

        // Then
        expect(routerReplace).toHaveBeenCalledWith('/')
      }
    )
  })

  describe("quand l'utilisateur est sur mobile", () => {
    let originalInnerWidth: PropertyDescriptor
    beforeEach(async () => {
      jest.useFakeTimers()
      originalInnerWidth = Object.getOwnPropertyDescriptor(
        window,
        'innerWidth'
      )!

      // Given
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 599,
      })

      // When
      await act(async () => {
        ;({ container } = render(
          <>
            <LayoutLoginClient>
              <p></p>
            </LayoutLoginClient>
            <div id={MODAL_ROOT_ID} />
          </>
        ))
      })
      await act(async () => {
        jest.runAllTimers()
      })
      jest.useRealTimers()
    })

    afterEach(() => {
      Object.defineProperty(window, 'innerWidth', originalInnerWidth)
    })

    it('a11y', async () => {
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it("affiche une modale d'onboarding", async () => {
      // Then
      expect(
        await screen.findByRole('heading', {
          level: 2,
          name: "Bienvenue sur l'espace mobile du conseiller",
        })
      ).toBeInTheDocument()
      expect(
        await screen.findByRole('heading', { level: 3 })
      ).toHaveAccessibleName('Un accès dédié à vos conversations')
      expect(
        await screen.findByText(
          "Retrouvez l'ensemble de vos conversations avec les bénéficiaires de votre portefeuille."
        )
      ).toBeInTheDocument()
      expect(
        await screen.findByText(
          "À ce jour, seul l'accès à la messagerie est disponible sur l'espace mobile."
        )
      ).toBeInTheDocument()
    })
  })
})
