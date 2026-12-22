import { act, screen, within } from '@testing-library/react'
import { AxeResults } from 'axe-core'
import { axe } from 'jest-axe'
import React from 'react'

import OffrePage from 'app/(connected)/(with-sidebar)/(with-chat)/offres/[typeOffre]/[idOffre]/OffrePage'
import { unDetailServiceCivique } from 'fixtures/offre'
import { DetailServiceCivique, TypeMissionEngagement } from 'interfaces/offre'
import getByDescriptionTerm, { getByTextContent } from 'tests/querySelector'
import renderWithContexts from 'tests/renderWithContexts'

jest.mock('components/PageActionsPortal')

describe('OffrePage client side - Service civique', () => {
  let container: HTMLElement
  let offre: DetailServiceCivique

  beforeEach(async () => {
    // Given
    offre = unDetailServiceCivique()

    // When
    ;({ container } = await renderWithContexts(<OffrePage offre={offre} />))
  })

  it('a11y', async () => {
    let results: AxeResults

    await act(async () => {
      results = await axe(container)
    })

    expect(results!).toHaveNoViolations()
  })

  it('permet de partager le service civique', () => {
    // Then
    expect(
      screen.getByRole('link', {
        name: `Partager offre ${offre.titre}`,
      })
    ).toHaveAttribute('href', `/offres/service-civique/${offre.id}/partage`)
  })

  it("affiche les informations principales de l'offre", () => {
    const section = screen.getByRole('region', {
      name: 'Informations du service civique',
    })
    expect(
      within(section).getByRole('heading', { level: 3 })
    ).toHaveAccessibleName('Informations du service civique')

    expect(getByTextContent('Domaine : ' + offre.domaine)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: offre.titre,
      })
    ).toBeInTheDocument()
    expect(getByDescriptionTerm('Organisation', section)).toHaveTextContent(
      offre.organisation!
    )
    expect(getByDescriptionTerm('Localisation', section)).toHaveTextContent(
      offre.codeDepartement!
    )
    expect(getByDescriptionTerm('Date de début', section)).toHaveTextContent(
      'Commence le 17/02/2022'
    )
    expect(getByDescriptionTerm('Date de fin', section)).toHaveTextContent(
      'Termine le 17/07/2022'
    )
  })

  it('affiche le détail de la mission', () => {
    const section = screen.getByRole('region', {
      name: 'Mission',
    })
    expect(section).toBeInTheDocument()
    expect(
      within(section).getByRole('heading', { level: 3 })
    ).toHaveAccessibleName('Mission')

    expect(getByDescriptionTerm('Adresse', section)).toHaveTextContent(
      `${offre.adresseMission!}, ${offre.codePostal} ${offre.ville}`
    )
    expect(getByDescriptionTerm('Description', section)).toHaveTextContent(
      offre.description!
    )
    expect(
      within(getByDescriptionTerm('Lien offre', section)).getByRole('link', {
        name: 'Voir l’offre détaillée (nouvelle fenêtre)',
      })
    ).toHaveAttribute('href', offre.lienAnnonce)
  })

  it('affiche le détail de l’organisation', () => {
    const section = screen.getByRole('region', {
      name: 'Organisation',
    })
    expect(section).toBeInTheDocument()
    expect(
      within(section).getByRole('heading', { level: 3 })
    ).toHaveAccessibleName('Organisation')

    expect(getByDescriptionTerm('Nom', section)).toHaveTextContent(
      offre.organisation!
    )
    expect(
      within(getByDescriptionTerm('Lien organisation', section)).getByRole(
        'link',
        { name: 'Site de l’entreprise (nouvelle fenêtre)' }
      )
    ).toHaveAttribute('href', offre.urlOrganisation)
    expect(getByDescriptionTerm('Adresse', section)).toHaveTextContent(
      offre.adresseOrganisation!
    )
    expect(getByDescriptionTerm('Description', section)).toHaveTextContent(
      offre.descriptionOrganisation!
    )
  })
})

describe('OffrePage client side - Bénévolat', () => {
  let container: HTMLElement
  let offre: DetailServiceCivique

  beforeEach(async () => {
    // Given
    offre = {
      ...unDetailServiceCivique(),
      typeMission: TypeMissionEngagement.BENEVOLAT,
      domaine: 'education',
      aDistance: true,
      rythme: '2 heures par semaine',
      nombrePlaces: 3,
      prerequis: ['Être patient'],
      publicsAides: ['children', 'seniors'],
      ouvertAuxMineurs: false,
      accessiblePMR: true,
      indemnisation: {
        montant: 60,
        montantMax: 130,
        unite: 'day',
        type: 'gross',
      },
    }

    // When
    ;({ container } = await renderWithContexts(<OffrePage offre={offre} />))
  })

  it('a11y', async () => {
    let results: AxeResults

    await act(async () => {
      results = await axe(container)
    })

    expect(results!).toHaveNoViolations()
  })

  it('affiche le type, le domaine et les informations de la mission', () => {
    // Then
    expect(getByTextContent('Type de mission : Bénévolat')).toBeInTheDocument()
    expect(getByTextContent('Domaine : Éducation')).toBeInTheDocument()

    const section = screen.getByRole('region', {
      name: 'Informations du service civique',
    })
    expect(getByDescriptionTerm('Lieu', section)).toHaveTextContent(
      'Mission à distance'
    )
    expect(getByDescriptionTerm('Rythme', section)).toHaveTextContent(
      '2 heures par semaine'
    )
    expect(getByDescriptionTerm('Nombre de places', section)).toHaveTextContent(
      '3 bénévoles recherchés'
    )
    expect(getByDescriptionTerm('Indemnisation', section)).toHaveTextContent(
      'Entre 60 et 130 € brut par jour'
    )
  })

  it('affiche pour qui est la mission', () => {
    // Then
    const section = screen.getByRole('region', { name: 'Pour qui' })
    expect(within(section).getByText('Être patient')).toBeInTheDocument()
    expect(within(section).getByText('Enfants')).toBeInTheDocument()
    expect(within(section).getByText('Personnes âgées')).toBeInTheDocument()
    expect(
      within(section).getByText('Mission ouverte aux majeurs uniquement')
    ).toBeInTheDocument()
    expect(
      within(section).getByText('Accessible aux personnes à mobilité réduite')
    ).toBeInTheDocument()
  })

  it('propose son aide sur le site de la mission', () => {
    // Then
    expect(
      screen.getByRole('link', { name: /Je propose mon aide/ })
    ).toHaveAttribute('href', offre.lienAnnonce)
  })
})
