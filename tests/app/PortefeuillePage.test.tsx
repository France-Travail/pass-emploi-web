import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxeResults } from 'axe-core'
import { axe } from 'jest-axe'
import { DateTime } from 'luxon'
import { notFound, useRouter } from 'next/navigation'
import React from 'react'

import PortefeuillePage from 'app/(connected)/(with-sidebar)/(with-chat)/mes-jeunes/PortefeuillePage'
import {
  desBeneficiairesAvecActionsNonTerminees,
  unBeneficiaireAvecActionsNonTerminees,
  unDetailBeneficiaire,
} from 'fixtures/beneficiaire'
import { unConseiller, unMessageInformatif } from 'fixtures/conseiller'
import { Conseiller } from 'interfaces/conseiller'
import {
  structureAvenirPro,
  structureFTCej,
  structureMilo,
} from 'interfaces/structure'
import { AlerteParam } from 'referentiel/alerteParam'
import {
  changerVisibiliteComptageHeures,
  getComptageHeuresPortefeuille,
  getJeuneDetailsClientSide,
} from 'services/beneficiaires.service'
import { recupererBeneficiaires } from 'services/conseiller.service'
import { countMessagesNotRead, signIn } from 'services/messages.service'
import renderWithContexts from 'tests/renderWithContexts'
import { ConseillerProvider } from 'utils/conseiller/conseillerContext'
import { toShortDate } from 'utils/date'

import { desListes } from '../../fixtures/listes'
import {
  BeneficiaireAvecCompteursActionsRdvs,
  DetailBeneficiaire,
} from '../../interfaces/beneficiaire'

jest.mock('services/messages.service')
jest.mock('services/beneficiaires.service')
jest.mock('services/conseiller.service')
jest.mock('components/PageActionsPortal')
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
  useSearchParams: jest.fn(),
  notFound: jest.fn(),
}))

describe('PortefeuillePage client side', () => {
  let container: HTMLElement
  let alerteSetter: (key: AlerteParam | undefined, target?: string) => void
  let refresh: jest.Mock
  const jeunes = desBeneficiairesAvecActionsNonTerminees()
  beforeEach(() => {
    alerteSetter = jest.fn()
    refresh = jest.fn(() => Promise.resolve())
    ;(useRouter as jest.Mock).mockReturnValue({
      replace: jest.fn(),
      refresh,
    })
    ;(signIn as jest.Mock).mockResolvedValue(undefined)
    ;(countMessagesNotRead as jest.Mock).mockImplementation((ids: string[]) =>
      Promise.resolve(
        ids.reduce(
          (mapped, id) => ({ ...mapped, [id]: 2 }),
          {} as { [id: string]: number }
        )
      )
    )
    const detailBeneficaire: DetailBeneficiaire = unDetailBeneficiaire({
      peutVoirLeComptageDesHeures: false,
    })
    ;(getJeuneDetailsClientSide as jest.Mock).mockResolvedValue(
      detailBeneficaire
    )
  })

  describe('Contenu de page', () => {
    beforeEach(async () => {
      // WHEN
      ;({ container } = await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('permet de gérer les listes', async () => {
      // Then
      expect(
        screen.getByRole('link', { name: 'Gérer mes listes' })
      ).toHaveAttribute('href', '/mes-jeunes/listes')
    })

    it("affiche la liste des bénéficiaires s'il en a", async () => {
      //THEN
      expect(screen.getAllByRole('row')).toHaveLength(jeunes.length + 1)
      jeunes.forEach((jeune) => {
        expect(screen.getByText(jeune.actionsCreees)).toBeInTheDocument()
      })

      expect(() =>
        screen.getByText("Vous n'avez pas encore intégré de bénéficiaires.")
      ).toThrow()
      expect(() => screen.getByText(/transférés temporairement/)).toThrow()
    })

    it('permet de trier bénéficiaire par nom', async () => {
      //when
      const button = screen.getByRole('button', {
        name: /Trier par nom/i,
      })

      //then
      expect(button).toHaveAttribute(
        'title',
        'Trier par nom ordre alphabétique'
      )

      await userEvent.click(button)

      expect(button).toHaveAttribute(
        'title',
        'Trier par nom ordre alphabétique inversé'
      )
    })

    it('permet de trier bénéficiaire par dernière activité ', async () => {
      //when
      const button = screen.getByRole('button', {
        name: /Trier par dernière activité/i,
      })

      //then
      expect(button).toHaveAttribute(
        'title',
        'Trier par dernière activité ordre chronologique'
      )

      await userEvent.click(button)

      expect(button).toHaveAttribute(
        'title',
        'Trier par dernière activité ordre chronologique'
      )
    })

    describe("affiche le statut d'activation du compte d'un jeune", () => {
      it("si le compte n'a pas été activé", () => {
        const row = screen.getByRole('cell', {
          name: 'Sanfamiye Nadia CEJ Sans situation',
        }).parentElement!

        //THEN
        expect(
          within(row).getByRole('cell', { name: 'Compte non activé' })
        ).toBeInTheDocument()
      })

      it('si le compte a été activé', () => {
        const row = screen.getByRole('cell', {
          name: 'Jirac Kenji CEJ Sans situation',
        }).parentElement!

        //THEN
        expect(
          within(row).getByRole('cell', { name: 'Le 07/12/2021 à 18:30' })
        ).toBeInTheDocument()
      })
    })

    describe("affiche la réaffectation temporaire d'un jeune", () => {
      it('si le compte a été réaffecté temporairement', () => {
        expect(
          screen.getByRole('cell', {
            name: "bénéficiaire temporaire D'Aböville-Muñoz François Maria CEJ Sans situation",
          })
        ).toBeInTheDocument()
      })

      it("si le compte n'a pas été réaffecté temporairement", () => {
        const row = screen.getByRole('cell', {
          name: 'Sanfamiye Nadia CEJ Sans situation',
        }).parentElement!

        //THEN
        expect(() => within(row).getByText(/bénéficiaire temporaire/)).toThrow()
      })
    })

    it('masque le header du tableau', () => {
      expect(screen.getAllByRole('rowgroup')[0]).toHaveAttribute(
        'class',
        'sr-only'
      )
    })
  })

  describe('quand le conseiller a des bénéficiaires à récupérer', () => {
    let conseiller: Conseiller
    beforeEach(async () => {
      // Given
      ;(useRouter as jest.Mock).mockReturnValue({
        replace: jest.fn(),
        refresh: refresh,
      })

      await act(async () => {
        conseiller = unConseiller({ aDesBeneficiairesARecuperer: true })
        await renderWithContexts(
          <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
          {
            customConseiller: conseiller,
            customAlerte: { setter: alerteSetter },
          }
        )
      })
    })

    it('affiche un message d’information', () => {
      // Then
      expect(
        screen.getByText(
          'Certains de vos bénéficiaires ont été transférés temporairement.'
        )
      ).toBeInTheDocument()
    })

    it('permet de récupérer les bénéficiaires', async () => {
      // Given
      const boutonRecuperationBeneficiaires = screen.getByRole('button', {
        name: 'Récupérer ces bénéficiaires',
      })

      // When
      await userEvent.click(boutonRecuperationBeneficiaires)

      // Then
      expect(recupererBeneficiaires).toHaveBeenCalledWith()
      expect(alerteSetter).toHaveBeenCalledWith('recuperationBeneficiaires')
      expect(refresh).toHaveBeenCalled()
    })
  })

  describe('quand le conseiller est MILO', () => {
    const now = DateTime.fromISO('2025-06-18T13:23:13.600+00:00')
    const beneficiaireAvecStructureDifferente =
      unBeneficiaireAvecActionsNonTerminees({
        prenom: 'Aline',
        id: 'id-beneficiaire-autre-structure',
        structureMilo: { id: '2' },
        dispositif: 'PACEA',
      })

    beforeEach(async () => {
      //GIVEN
      jest.spyOn(DateTime, 'now').mockReturnValue(now)
      ;(getComptageHeuresPortefeuille as jest.Mock).mockResolvedValue({
        comptages: [
          { idBeneficiaire: 'id-beneficiaire-1', nbHeuresDeclarees: 15 },
          { idBeneficiaire: 'id-beneficiaire-2', nbHeuresDeclarees: 1 },
          { idBeneficiaire: 'id-beneficiaire-3', nbHeuresDeclarees: 12 },
        ],
        dateDerniereMiseAJour: now.minus({ hour: 1, minute: 5 }).toISO(),
      })
      ;({ container } = await renderWithContexts(
        <PortefeuillePage
          conseillerJeunes={[...jeunes, beneficiaireAvecStructureDifferente]}
          isFromEmail
          page={1}
        />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('permer de créer un jeune MILO', async () => {
      //THEN
      expect(
        screen.getByRole('link', {
          name: 'Ajouter un bénéficiaire',
        })
      ).toHaveAttribute('href', '/mes-jeunes/creation-jeune')
    })

    it('affiche la période en cours', () => {
      const DEBUT_PERIODE = toShortDate(DateTime.now().startOf('week'))
      const FIN_PERIODE = toShortDate(DateTime.now().endOf('week'))

      expect(
        screen.getByText(`Semaine du ${DEBUT_PERIODE} au ${FIN_PERIODE}`)
      ).toBeInTheDocument()
    })

    it('affiche la date de dernière mise à jour des heures', () => {
      expect(
        screen.getByText(
          'Mise à jour du compteur d’heures il y a 1 heures 5 minutes'
        )
      ).toBeInTheDocument()
    })

    it('permet de filtrer bénéficiaires par dispositif', async () => {
      // Given
      const buttonFiltres = screen.getByRole('button', {
        name: 'Filtrer par dispositifs',
      })

      // When
      await userEvent.click(buttonFiltres)
      await userEvent.click(screen.getByRole('radio', { name: 'CEJ' }))
      await userEvent.click(
        screen.getByRole('button', {
          name: 'Valider la sélection du dispositif',
        })
      )

      // Then
      let portefeuille = screen.getByRole('table')
      expect(within(portefeuille).getAllByRole('row')).toHaveLength(3 + 1)
      expect(() => within(portefeuille).getByText('PACEA')).toThrow()

      // When
      await userEvent.click(buttonFiltres)
      await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
      await userEvent.click(
        screen.getByRole('button', {
          name: 'Valider la sélection du dispositif',
        })
      )

      // Then
      portefeuille = screen.getByRole('table')
      expect(within(portefeuille).getAllByRole('row')).toHaveLength(1 + 1)
      expect(() => within(portefeuille).getByText('CEJ')).toThrow()

      // When
      await userEvent.click(buttonFiltres)
      await userEvent.click(
        screen.getByRole('radio', { name: 'Tous les dispositifs' })
      )
      await userEvent.click(
        screen.getByRole('button', {
          name: 'Valider la sélection du dispositif',
        })
      )

      // Then
      portefeuille = screen.getByRole('table')
      expect(within(portefeuille).getAllByRole('row')).toHaveLength(4 + 1)
    })

    it("affiche la colonne nombre d'actions des bénéficiaires", () => {
      // Then
      expect(
        screen.getByRole('columnheader', { name: /Actions/ })
      ).toBeInTheDocument()
    })

    it('affiche la colonne nombre de rendez-vous des bénéficiaires', () => {
      // Then
      expect(
        screen.getByRole('columnheader', { name: 'RDV et ateliers' })
      ).toBeInTheDocument()
    })

    it('affiche la colonne nombre d’heures déclarées', () => {
      // Then
      expect(
        screen.getByRole('columnheader', { name: 'Nombre d’heures déclarées' })
      ).toBeInTheDocument()
    })

    it('affiche si la structure du bénéficiaire est différente', () => {
      //THEN
      expect(
        screen.getByRole('cell', {
          name: /Ce bénéficiaire est rattaché à une Mission Locale différente de la vôtre. Jirac Kenji/,
        }).parentElement!
      ).toBeInTheDocument()
    })

    it('affiche les heures déclarées', () => {
      const row1 = screen.getByRole('cell', {
        name: /Accéder à la fiche de Jirac Kenji/,
      }).parentElement!
      const row2 = screen.getByRole('cell', {
        name: /Accéder à la fiche de Sanfamiye Nadia/,
      }).parentElement!
      const row3 = screen.getByRole('cell', {
        name: /Accéder à la fiche de D'Aböville-Muñoz François Maria/,
      }).parentElement!

      //THEN
      expect(
        within(row1).getByRole('cell', {
          name: '15h déclarées',
        })
      ).toBeInTheDocument()
      expect(
        within(row2).getByRole('cell', {
          name: '1h déclarée',
        })
      ).toBeInTheDocument()
      expect(
        within(row3).getByRole('cell', {
          name: '12h déclarées',
        })
      ).toBeInTheDocument()
    })

    it('permet de trier bénéficiaires par heures déclarées', async () => {
      //when
      const button = screen.getByRole('button', {
        name: /Trier par heures/i,
      })

      //then
      expect(button).toHaveAttribute(
        'title',
        'Trier par heures ordre alphabétique inversé'
      )

      await userEvent.click(button)

      expect(button).toHaveAttribute(
        'title',
        'Trier par heures ordre alphabétique'
      )
    })

    describe("Toggle compteur d'heures", () => {
      it('affiche le toggle pour les bénéficiaires CEJ', () => {
        // Then
        expect(
          screen.getByRole('switch', {
            name: /Compteur d'heures pour Jirac Kenji/i,
          })
        ).toBeInTheDocument()
        expect(
          screen.getByRole('switch', {
            name: /Compteur d'heures pour Sanfamiye Nadia/i,
          })
        ).toBeInTheDocument()
        expect(
          screen.getByRole('switch', {
            name: /Compteur d'heures pour D'Aböville-Muñoz François Maria/i,
          })
        ).toBeInTheDocument()
      })

      it("n'affiche pas le toggle pour les bénéficiaires non CEJ (PACEA)", () => {
        // Given
        const row = screen.getByRole('cell', {
          name: /Ce bénéficiaire est rattaché à une Mission Locale différente de la vôtre. Jirac Aline/,
        }).parentElement!

        // Then
        expect(() =>
          within(row).getByRole('switch', {
            name: /Compteur d'heures/i,
          })
        ).toThrow()
      })
    })
  })

  describe("quand le conseiller est MILO - Toggle compteur d'heures - interactions", () => {
    const now = DateTime.fromISO('2025-06-18T13:23:13.600+00:00')

    beforeEach(async () => {
      //GIVEN
      const modalRoot = document.createElement('div')
      modalRoot.setAttribute('id', 'modal-root')
      document.body.appendChild(modalRoot)

      jest.spyOn(DateTime, 'now').mockReturnValue(now)
      ;(getComptageHeuresPortefeuille as jest.Mock).mockResolvedValue({
        comptages: [
          { idBeneficiaire: 'id-beneficiaire-1', nbHeuresDeclarees: 15 },
          { idBeneficiaire: 'id-beneficiaire-2', nbHeuresDeclarees: 1 },
          { idBeneficiaire: 'id-beneficiaire-3', nbHeuresDeclarees: 12 },
        ],
        dateDerniereMiseAJour: now.minus({ hour: 1, minute: 5 }).toISO(),
      })
      ;(changerVisibiliteComptageHeures as jest.Mock).mockResolvedValue(
        undefined
      )
    })

    afterEach(() => {
      const modalRoot = document.getElementById('modal-root')
      if (modalRoot) {
        document.body.removeChild(modalRoot)
      }
    })

    it('appelle notFound quand getJeuneDetailsClientSide retourne undefined', async () => {
      // Given
      ;(getJeuneDetailsClientSide as jest.Mock).mockResolvedValue(undefined)
      ;(useRouter as jest.Mock).mockReturnValue({
        replace: jest.fn(),
        refresh: jest.fn(),
      })

      // When
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )

      // Then
      await waitFor(() => {
        expect(notFound).toHaveBeenCalled()
      })
    })

    it("le compteur d'heure du beneficaire est actif quand getJeuneDetailsClientSide renvoie true ", async () => {
      // Given
      const detailBeneficiaire: DetailBeneficiaire = unDetailBeneficiaire({
        peutVoirLeComptageDesHeures: true,
      })
      ;(getJeuneDetailsClientSide as jest.Mock).mockResolvedValue(
        detailBeneficiaire
      )

      // When
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )

      const toggle = screen.getByRole('switch', {
        name: "Compteur d'heures pour Jirac Kenji",
      })

      // Then
      await waitFor(() => {
        expect(toggle).toBeChecked()
      })
    })

    it("ouvre la modal de confirmation lors de l'activation du compteur", async () => {
      // Given
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )
      const toggle = screen.getByRole('switch', {
        name: "Compteur d'heures pour Jirac Kenji",
      })

      // When
      await act(async () => {
        await userEvent.click(toggle)
      })

      // Then
      await waitFor(() => {
        expect(
          screen.getByRole('heading', {
            name: 'Information sur le comptage des heures',
          })
        ).toBeInTheDocument()
      })
      expect(
        screen.getByText(
          'Le compteur s’incrémente automatiquement à partir des événements, rendez-vous et actions.'
        )
      ).toBeInTheDocument()
    })

    it('active le compteur après confirmation dans la modal', async () => {
      // Given
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )
      const toggle = screen.getByRole('switch', {
        name: "Compteur d'heures pour Jirac Kenji",
      })

      expect(toggle).not.toBeChecked()

      // When
      await act(async () => {
        await userEvent.click(toggle)
      })

      expect(
        screen.getByText(
          'Le compteur s’incrémente automatiquement à partir des événements, rendez-vous et actions.'
        )
      ).toBeInTheDocument()

      await userEvent.click(
        screen.getByRole('button', { name: 'Activer le compteur d’heures' })
      )
      await waitFor(() => expect(toggle).toBeChecked())

      // Then
      await waitFor(() => {
        expect(changerVisibiliteComptageHeures).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          true
        )
      })

      await waitFor(() => {
        expect(toggle).toBeChecked()
      })
    })

    it("annule l'activation du compteur", async () => {
      // Given
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )

      const toggle = screen.getByRole('switch', {
        name: "Compteur d'heures pour Jirac Kenji",
      })

      // When
      await act(async () => {
        await userEvent.click(toggle)
      })

      await waitFor(() => {
        expect(
          screen.getByText('Information sur le comptage des heures')
        ).toBeInTheDocument()
      })

      const cancelButton = screen.getByRole('button', {
        name: 'Annuler',
      })

      await userEvent.click(cancelButton)

      // Then
      await waitFor(() => {
        expect(changerVisibiliteComptageHeures).not.toHaveBeenCalled()
      })
      expect(
        screen.queryByRole('heading', {
          name: 'Information sur le comptage des heures',
        })
      ).not.toBeInTheDocument()
    })

    // ajouter test expect sur progressbar quand l'accessibilité le pourra pour catch la barre non présente et présente
    it("n'affiche pas les ressources lié au comptage d'heure d'un bénéficiaire si il n'a pas de données", async () => {
      const jeunes: BeneficiaireAvecCompteursActionsRdvs[] = [
        unBeneficiaireAvecActionsNonTerminees(),
        unBeneficiaireAvecActionsNonTerminees({
          nom: 'Gérard',
          prenom: 'Bruno',
          id: 'id-beneficiaire-4',
        }),
      ]

      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: {
            agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
            structure: structureMilo,
            structureMilo: { nom: 'Agence', id: 'id-agence' },
          },
        }
      )

      const toggleBruno = screen.queryByRole('switch', {
        name: "Compteur d'heures pour Gérard Bruno",
      })

      const toggleKenji = screen.getByRole('switch', {
        name: "Compteur d'heures pour Jirac Kenji",
      })

      expect(toggleKenji).toBeInTheDocument()
      expect(toggleBruno).not.toBeInTheDocument()
    })
  })

  describe('quand le conseiller est France Travail', () => {
    beforeEach(async () => {
      //GIVEN
      ;({ container } = await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />,
        {
          customConseiller: { structure: structureFTCej },
        }
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('permer de créer un jeune FT', async () => {
      //THEN
      expect(
        screen.getByRole('link', {
          name: 'Ajouter un bénéficiaire',
        })
      ).toHaveAttribute('href', '/mes-jeunes/creation-jeune')
    })

    it("n'affiche pas le nombre d'actions des jeunes", () => {
      // Then
      expect(() =>
        screen.getByRole('columnheader', { name: 'Actions' })
      ).toThrow()
    })

    it("n'affiche pas la situation courante des jeunes", () => {
      // Then
      expect(() =>
        screen.getByRole('columnheader', { name: 'Situation' })
      ).toThrow()
    })
  })

  describe('quand le conseiller est Avenir Pro', () => {
    it('permet de filtrer bénéficiaires par liste', async () => {
      // Given
      const listes = desListes()
      await renderWithContexts(
        <PortefeuillePage
          conseillerJeunes={jeunes}
          isFromEmail
          page={1}
          listes={listes}
        />,
        {
          customConseiller: { structure: structureAvenirPro },
        }
      )

      const buttonFiltres = screen.getByRole('button', {
        name: 'Filtrer par listes',
      })

      // When
      await userEvent.click(buttonFiltres)
      await userEvent.click(
        screen.getByRole('radio', { name: listes[0].titre })
      )

      // Then
      let portefeuille = screen.getByRole('table')
      expect(within(portefeuille).getAllByRole('row')).toHaveLength(
        jeunes.length + 1
      )

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Valider la sélection des listes',
        })
      )

      expect(within(portefeuille).getAllByRole('row')).toHaveLength(1 + 1)

      // When
      await userEvent.click(buttonFiltres)
      await userEvent.click(
        screen.getByRole('radio', { name: 'Toutes les listes' })
      )
      await userEvent.click(
        screen.getByRole('button', {
          name: 'Valider la sélection des listes',
        })
      )

      // Then
      portefeuille = screen.getByRole('table')
      expect(within(portefeuille).getAllByRole('row')).toHaveLength(
        jeunes.length + 1
      )
    })
  })

  describe('quand le conseiller est un conseiller département', () => {
    beforeEach(async () => {
      //GIVEN
      const jeune = unBeneficiaireAvecActionsNonTerminees()

      ;({ container } = await renderWithContexts(
        <PortefeuillePage conseillerJeunes={[jeune]} isFromEmail page={1} />,
        {
          customConseiller: { structure: 'CONSEIL_DEPT' },
        }
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('permer de créer un jeune FT', async () => {
      //THEN
      expect(
        screen.getByRole('link', {
          name: 'Ajouter un bénéficiaire',
        })
      ).toHaveAttribute('href', '/mes-jeunes/creation-jeune')
    })

    it('n’affiche pas le nombre de démarche créés dans la semaine par les bénéficiaires', () => {
      // Then
      expect(() =>
        screen.getByRole('columnheader', { name: 'Démarches créées' })
      ).toThrow()
    })

    it('affiche le nombre de messages non lus', () => {
      // Then
      expect(
        screen.getByRole('columnheader', {
          name: 'Messages non lus par le bénéficiaire',
        })
      ).toBeInTheDocument()
    })
  })

  describe("quand le conseiller n'a pas de jeune", () => {
    it("n'affiche pas la recherche de jeune", async () => {
      // GIVEN
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={[]} isFromEmail page={1} />
      )

      // Then
      expect(() =>
        screen.getByLabelText(
          /Rechercher un bénéficiaire par son nom ou prénom/
        )
      ).toThrow()
    })

    it('affiche un message invitant à ajouter des bénéficiaires', async () => {
      // GIVEN
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={[]} isFromEmail page={1} />
      )

      //THEN
      expect(
        screen.getByText(
          'Vous n’avez pas encore de bénéficiaire rattaché à votre portefeuille.'
        )
      ).toBeInTheDocument()
      expect(() => screen.getAllByRole('row')).toThrow()
    })

    describe('quand le conseiller a des bénéficiaires à récupérer', () => {
      beforeEach(async () => {
        // GIVEN
        const conseiller = unConseiller({
          aDesBeneficiairesARecuperer: true,
        })
        await renderWithContexts(
          <PortefeuillePage conseillerJeunes={[]} isFromEmail page={1} />,
          { customConseiller: conseiller }
        )
      })

      it("n'affiche pas de message invitant à ajouter des bénéficiaires", () => {
        //THEN
        expect(() =>
          screen.getByText("Vous n'avez pas encore intégré de bénéficiaires.")
        ).toThrow()
        expect(() => screen.getAllByRole('row')).toThrow()
      })

      it('permet de recupérer les bénéficiaires', () => {
        expect(
          screen.getByText(/Vos bénéficiaires ont été transférés/)
        ).toBeInTheDocument()
        expect(
          screen.getByRole('button', { name: 'Récupérer les bénéficiaires' })
        ).toBeInTheDocument()
      })
    })
  })

  describe('quand la récupération des messages non lus échoue', () => {
    it('affiche la liste des jeunes', async () => {
      // GIVEN
      ;(countMessagesNotRead as jest.Mock).mockRejectedValue(new Error())

      // WHEN
      await renderWithContexts(
        <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />
      )

      //THEN
      expect(screen.getAllByRole('row')).toHaveLength(jeunes.length + 1)
    })
  })

  describe('quand un dossier Milo sans compte est fourni', () => {
    beforeEach(async () => {
      // Given
      const modalRoot = document.createElement('div')
      modalRoot.setAttribute('id', 'modal-root')
      document.body.appendChild(modalRoot)
      jest.spyOn(window.history, 'replaceState')

      // When
      await renderWithContexts(
        <PortefeuillePage
          conseillerJeunes={jeunes}
          isFromEmail={false}
          page={1}
          dossierMiloSansCompte='123456'
        />,
        { customConseiller: { structure: structureMilo } }
      )
    })

    afterEach(() => {
      document.getElementById('modal-root')?.remove()
    })

    it('a11y', async () => {
      const modale = await screen.findByRole('dialog')
      let results: AxeResults

      await act(async () => {
        results = await axe(modale)
      })

      expect(results!).toHaveNoViolations()
    })

    it('propose de créer le compte du bénéficiaire', async () => {
      // Then
      expect(
        await screen.findByRole('heading', {
          name: 'Créez le compte de ce jeune',
        })
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          /pas encore de compte sur l’application 1jeune1solution/
        )
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Créer le compte' })
      ).toHaveAttribute('href', '/mes-jeunes/creation-jeune?dossierMilo=123456')
    })

    it('ferme la modale et nettoie l’URL au clic sur Plus tard', async () => {
      // When
      await userEvent.click(
        await screen.findByRole('button', { name: 'Plus tard' })
      )

      // Then
      expect(
        screen.queryByRole('heading', { name: 'Créez le compte de ce jeune' })
      ).not.toBeInTheDocument()
      expect(window.history.replaceState).toHaveBeenCalledWith(
        null,
        '',
        '/mes-jeunes'
      )
    })
  })

  describe('quand un message informatif est fourni', () => {
    it('affiche le bandeau avec le titre et le contenu du message', async () => {
      // GIVEN
      const conseiller = unConseiller()
      const messageInformatif = unMessageInformatif({
        titre: 'Votre application évolue',
        contenu:
          'Le 15 octobre 2026, l’application pass emploi ne sera plus disponible.\nNous vous recommandons de ne plus ajouter de nouveaux bénéficiaires.',
      })

      // WHEN
      await renderWithContexts(
        <ConseillerProvider conseiller={conseiller}>
          <PortefeuillePage
            conseillerJeunes={jeunes}
            isFromEmail
            page={1}
            messageInformatif={messageInformatif}
          />
        </ConseillerProvider>
      )

      // THEN
      const bandeau = screen.getByRole('status', {
        name: /Votre application évolue/i,
      })
      expect(bandeau).toBeInTheDocument()
      const contenu = screen.getByText(
        /Le 15 octobre 2026, l’application pass emploi ne sera plus disponible\./i
      )
      expect(contenu).toHaveClass('whitespace-pre-line')
      expect(contenu).toHaveTextContent(
        'Nous vous recommandons de ne plus ajouter de nouveaux bénéficiaires.'
      )
      expect(within(bandeau).queryByRole('link')).not.toBeInTheDocument()
    })

    describe('quand le message a un bouton', () => {
      const messageAvecBouton = unMessageInformatif({
        id: 12,
        titre: 'Votre avis compte',
        contenu: 'Répondez à notre questionnaire en 3 minutes.',
        cta: { label: 'Donner mon avis', url: 'https://tally.so/r/exemple' },
      })

      beforeEach(async () => {
        // GIVEN
        window._paq = []

        // WHEN
        await renderWithContexts(
          <ConseillerProvider conseiller={unConseiller()}>
            <PortefeuillePage
              conseillerJeunes={jeunes}
              isFromEmail
              page={1}
              messageInformatif={messageAvecBouton}
            />
          </ConseillerProvider>
        )
      })

      it('affiche le bouton dans le bandeau, avec son libellé', () => {
        // THEN
        const bandeau = screen.getByRole('status', {
          name: 'Votre avis compte',
        })
        expect(
          within(bandeau).getByRole('link', {
            name: 'Donner mon avis (nouvelle fenêtre)',
          })
        ).toHaveTextContent('Donner mon avis')
      })

      it('ouvre le lien du bouton dans un nouvel onglet', () => {
        // THEN
        const bouton = screen.getByRole('link', {
          name: 'Donner mon avis (nouvelle fenêtre)',
        })
        expect(bouton).toHaveAttribute('href', 'https://tally.so/r/exemple')
        expect(bouton).toHaveAttribute('target', '_blank')
        expect(bouton).toHaveAttribute('rel', 'noreferrer noopener')
      })

      it('compte le clic sur le bouton dans Matomo', async () => {
        // GIVEN
        const bouton = screen.getByRole('link', {
          name: 'Donner mon avis (nouvelle fenêtre)',
        })
        bouton.addEventListener('click', (event) => event.preventDefault())

        // WHEN
        await userEvent.click(bouton)

        // THEN
        expect(window._paq).toContainEqual([
          'trackEvent',
          'Bandeau informatif',
          'Bandeau informatif Clic bouton',
          'Bandeau informatif Votre avis compte (communication 12)',
        ])
      })
    })
  })

  describe("quand aucun message informatif n'est fourni", () => {
    it("n'affiche pas de bandeau d'information", async () => {
      // GIVEN
      const conseiller = unConseiller()

      // WHEN
      await renderWithContexts(
        <ConseillerProvider conseiller={conseiller}>
          <PortefeuillePage conseillerJeunes={jeunes} isFromEmail page={1} />
        </ConseillerProvider>
      )

      // THEN
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })
})
