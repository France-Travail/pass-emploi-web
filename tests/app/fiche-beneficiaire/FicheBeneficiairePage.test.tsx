import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxeResults } from 'axe-core'
import { axe } from 'jest-axe'
import { DateTime } from 'luxon'
import { useRouter } from 'next/navigation'
import React, { Dispatch, SetStateAction } from 'react'

import FicheBeneficiairePage from 'app/(connected)/(with-sidebar)/(with-chat)/mes-jeunes/[idJeune]/FicheBeneficiairePage'
import AlerteDisplayer from 'components/layouts/AlerteDisplayer'
import { desCategories } from 'fixtures/action'
import {
  desIndicateursSemaine,
  unBeneficiaireChat,
  unDetailBeneficiaire,
  uneDemarche,
  uneListeDeDemarches,
  uneMetadonneeFavoris,
} from 'fixtures/beneficiaire'
import { unConseiller } from 'fixtures/conseiller'
import { uneListeDOffres } from 'fixtures/favoris'
import { desMotifsDeSuppression } from 'fixtures/referentiel'
import {
  BeneficiaireEtChat,
  CategorieSituation,
  Demarche,
} from 'interfaces/beneficiaire'
import { Fonctionnalite } from 'interfaces/fonctionnalite'
import { StatutDemarche } from 'interfaces/json/beneficiaire'
import { Structure, structureFTCej, structureMilo } from 'interfaces/structure'
import { AlerteParam } from 'referentiel/alerteParam'
import { getActionsBeneficiaire } from 'services/actions.service'
import {
  changerDispositifAvecMotif,
  changerVisibiliteComptageHeures,
  getComptageHeuresFicheBeneficiaire,
  getDemarchesBeneficiaireClientSide,
  getIndicateursBeneficiaire,
  getMotifsSuppression,
  modifierDispositif,
  renvoyerEmailActivation,
} from 'services/beneficiaires.service'
import { getOffres } from 'services/favoris.service'
import getByDescriptionTerm from 'tests/querySelector'
import renderWithContexts from 'tests/renderWithContexts'
import { ApiError } from 'utils/httpClient'

jest.mock('services/beneficiaires.service')
jest.mock('services/actions.service')
jest.mock('services/favoris.service')
jest.mock('components/ModalContainer')

describe('FicheBeneficiairePage client side', () => {
  const mockRefreshLocal = jest.fn()

  beforeEach(async () => {
    ;(getIndicateursBeneficiaire as jest.Mock).mockResolvedValue(
      desIndicateursSemaine()
    )
    ;(getComptageHeuresFicheBeneficiaire as jest.Mock).mockResolvedValue({
      nbHeuresDeclarees: 1,
      nbHeuresValidees: 12,
      dateDerniereMiseAJour: '2025-05-15T00:00:00.000Z',
    })
    ;(getActionsBeneficiaire as jest.Mock).mockResolvedValue([])
    ;(getOffres as jest.Mock).mockResolvedValue([])
    ;(useRouter as jest.Mock).mockReturnValue({ replace: jest.fn() })
  })

  describe('pour tous les conseillers', () => {
    it('modifie le currentJeune', async () => {
      // Given
      const setCurrentConversation = jest.fn()
      const beneficiaire = unDetailBeneficiaire()
      const conversation = unBeneficiaireChat({ ...beneficiaire })

      // When
      await renderWithContexts(
        <FicheBeneficiairePage
          estMilo={true}
          beneficiaire={beneficiaire}
          historiqueConseillers={[]}
          rdvs={[]}
          categoriesActions={desCategories()}
          ongletInitial='actions'
        />,
        {
          customChats: [conversation],
          customCurrentConversation: { setter: setCurrentConversation },
          customConseiller: { id: beneficiaire.idConseiller },
        }
      )

      // Then
      expect(setCurrentConversation).toHaveBeenCalledWith(conversation)
    })
  })

  describe('pour les conseillers non référent', () => {
    let container: HTMLElement
    let setCurrentConversation: Dispatch<
      SetStateAction<BeneficiaireEtChat | undefined>
    >
    beforeEach(async () => {
      // Given
      setCurrentConversation = jest.fn()

      // When
      ;({ container } = await renderWithContexts(
        <FicheBeneficiairePage
          estMilo={true}
          beneficiaire={unDetailBeneficiaire()}
          historiqueConseillers={[]}
          rdvs={[]}
          categoriesActions={desCategories()}
          ongletInitial='actions'
        />,
        {
          customConseiller: { id: 'fake-id' },
          customCurrentConversation: { setter: setCurrentConversation },
        }
      ))
    })

    it('a11y', async () => {
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('ne modifie pas le currentJeune', async () => {
      //Then
      expect(setCurrentConversation).not.toHaveBeenCalled()
    })

    it("restreint l'accès aux boutons", async () => {
      //Then
      expect(
        screen.queryByRole('button', { name: 'Supprimer ce compte' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Créer un rendez-vous' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Créer une action' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Renvoyer l’email d’activation' })
      ).not.toBeInTheDocument()
    })

    it('affiche un encart lecture seule', async () => {
      //Then
      expect(screen.getByText('Vous êtes en lecture seule')).toBeInTheDocument()
      expect(
        screen.getByText(
          'Vous pouvez uniquement lire la fiche de ce bénéficiaire car il ne fait pas partie de votre portefeuille.'
        )
      ).toBeInTheDocument()
    })
  })

  describe('pour les conseillers Milo', () => {
    it('a11y', async () => {
      const container = await renderFicheJeuneMilo()
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('affiche la situation du bénéficiaire', async () => {
      // When
      await renderFicheJeuneMilo({
        situation: CategorieSituation.CONTRAT_DE_VOLONTARIAT_BENEVOLAT,
      })

      // Then
      expect(getByDescriptionTerm('Situation')).toHaveTextContent(
        'Contrat de volontariat - bénévolat'
      )
    })

    it('affiche le dispositif du bénéficiaire', async () => {
      // When
      await renderFicheJeuneMilo()

      // Then
      expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('CEJ')
      expect(
        screen.getByRole('button', {
          name: 'Changer le bénéficiaire de dispositif',
        })
      ).toBeInTheDocument()
    })

    describe('compteur d’heures', () => {
      beforeEach(async () => {
        await renderFicheJeuneMilo()
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: mockRefreshLocal,
        })
      })

      it('affiche le nombre d’heures déclarées et validées', async () => {
        // Then
        expect(
          screen.getByText('Dernière mise à jour le 15/05/2025 à 02:00')
        ).toBeInTheDocument()
        expect(
          screen.getByRole('progressbar', { name: '1h déclarée' })
        ).toBeInTheDocument()
        expect(
          screen.getByRole('progressbar', { name: '12h validées' })
        ).toBeInTheDocument()
      })

      it("demande une confirmation avant d'activer puis active après confirmation", async () => {
        // Given
        const switchComptageHeures = screen.getByRole('switch', {
          name: 'Afficher le compteur à votre bénéficiaire',
        })
        expect(switchComptageHeures).not.toBeChecked()

        // When: clic sur le switch -> ouvre le modal
        await userEvent.click(switchComptageHeures)

        // Then: le modal s'affiche
        const modalTitle = screen.getByText(
          'Information sur le comptage des heures'
        )
        expect(modalTitle).toBeInTheDocument()

        // When: confirmation
        await userEvent.click(
          screen.getByRole('button', { name: 'Activer le compteur d’heures' })
        )

        // Then: l'appel API est fait et le switch devient coché
        await waitFor(() =>
          expect(changerVisibiliteComptageHeures).toHaveBeenCalledWith(
            'id-beneficiaire-1',
            true
          )
        )
        expect(switchComptageHeures).toBeChecked()
        expect(mockRefreshLocal).toHaveBeenCalled()
      })

      it("annule l'activation si on ferme le modal", async () => {
        // Given
        const switchComptageHeures = screen.getByRole('switch', {
          name: 'Afficher le compteur à votre bénéficiaire',
        })
        expect(switchComptageHeures).not.toBeChecked()

        // When: clic -> ouvre le modal
        await userEvent.click(switchComptageHeures)
        screen.getByText('Information sur le comptage des heures')

        // When: clic sur Annuler
        await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

        // Then: pas d'appel API, switch reste décoché, modal fermé
        expect(changerVisibiliteComptageHeures).not.toHaveBeenCalled()
        expect(switchComptageHeures).not.toBeChecked()
        await waitFor(() =>
          expect(
            screen.queryByRole('heading', {
              name: 'Information sur le comptage des heures',
            })
          ).not.toBeInTheDocument()
        )
      })
    })

    describe('changement de dispositif', () => {
      let mockRefresh: jest.Mock
      let alerteSetter: jest.Mock

      beforeEach(async () => {
        // Given
        mockRefresh = jest.fn()
        alerteSetter = jest.fn()
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: mockRefresh,
        })
        ;(modifierDispositif as jest.Mock).mockResolvedValue(undefined)
        ;(changerDispositifAvecMotif as jest.Mock).mockResolvedValue(undefined)
        ;(getMotifsSuppression as jest.Mock).mockResolvedValue(
          desMotifsDeSuppression()
        )
        await renderFicheJeuneMilo({ alerteSetter })

        // When
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )
      })

      it('affiche le titre et les options vers les deux autres dispositifs', async () => {
        // Then
        expect(
          screen.getByText('Changement de dispositif sans perte de données')
        ).toBeInTheDocument()
        expect(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en Autre",
          })
        ).toBeInTheDocument()
        expect(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        ).toBeInTheDocument()
        expect(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en PACEA",
          })
        ).toBeInTheDocument()
      })

      it("n'ffiche pas le bouton de confirmation avant la sélection d'une raison", async () => {
        // Then
        expect(
          screen.queryByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        ).not.toBeInTheDocument()
        expect(modifierDispositif).not.toHaveBeenCalled()
      })

      it("exige le choix du dispositif d'arrivée en cas d'erreur de sélection", async () => {
        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )

        // Then
        expect(screen.queryByRole('radio', { name: 'CEJ' })).toBeNull()
        expect(
          screen.getByRole('button', {
            name: 'Confirmer le changement de dispositif',
          })
        ).toBeDisabled()
      })

      it('permet de passer le bénéficiaire en Autre (erreur de sélection)', async () => {
        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'Autre' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en Autre',
          })
        )

        // Then
        expect(modifierDispositif).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          'AUTRE'
        )
        expect(alerteSetter).toHaveBeenCalledWith(
          AlerteParam.changementDispositif,
          'Autre'
        )
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('Autre')
      })

      it("permet de passer le bénéficiaire en Autre (fin d'accompagnement)", async () => {
        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en Autre",
          })
        )
        await userEvent.selectOptions(
          screen.getByRole('combobox', {
            name: /Motif de fin d'accompagnement/,
          }),
          'Emploi durable (plus de 6 mois)'
        )
        await userEvent.type(
          screen.getByLabelText(/Date de fin d'accompagnement/),
          '2024-06-01'
        )
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en Autre',
          })
        )

        // Then
        expect(changerDispositifAvecMotif).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          'AUTRE',
          'Emploi durable (plus de 6 mois)',
          '2024-06-01'
        )
      })

      it('permet de changer le dispositif du bénéficiaire (erreur de sélection)', async () => {
        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        expect(modifierDispositif).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          'PACEA'
        )
        expect(mockRefresh).toHaveBeenCalled()
        expect(() =>
          screen.getByText(/Confirmation du changement de dispositif/)
        ).toThrow()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('PACEA')
      })

      it("permet de changer le dispositif du bénéficiaire (fin d'accompagnement)", async () => {
        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en PACEA",
          })
        )
        await userEvent.selectOptions(
          screen.getByRole('combobox', {
            name: /Motif de fin d'accompagnement/,
          }),
          'Emploi durable (plus de 6 mois)'
        )
        await userEvent.type(
          screen.getByLabelText(/Date de fin d'accompagnement/),
          '2024-06-01'
        )
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        expect(changerDispositifAvecMotif).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          'PACEA',
          'Emploi durable (plus de 6 mois)',
          '2024-06-01'
        )
        expect(mockRefresh).toHaveBeenCalled()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('PACEA')
      })

      it('affiche une erreur si le changement de dispositif échoue (erreur de sélection)', async () => {
        // Given
        ;(modifierDispositif as jest.Mock).mockRejectedValue(
          new Error('Forbidden')
        )

        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        expect(
          screen.getByRole('alert', {
            name: 'Une erreur est survenue lors du changement de dispositif. Veuillez réessayer.',
          })
        ).toBeInTheDocument()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('CEJ')
        expect(alerteSetter).not.toHaveBeenCalled()
        expect(mockRefresh).not.toHaveBeenCalled()
      })

      it("affiche une erreur si le changement de dispositif échoue (fin d'accompagnement)", async () => {
        // Given
        ;(changerDispositifAvecMotif as jest.Mock).mockRejectedValue(
          new Error('Bad Request')
        )

        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en PACEA",
          })
        )
        await userEvent.selectOptions(
          screen.getByRole('combobox', {
            name: /Motif de fin d'accompagnement/,
          }),
          'Emploi durable (plus de 6 mois)'
        )
        await userEvent.type(
          screen.getByLabelText(/Date de fin d'accompagnement/),
          '2024-06-01'
        )
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        expect(
          screen.getByRole('alert', {
            name: 'Une erreur est survenue lors du changement de dispositif. Veuillez réessayer.',
          })
        ).toBeInTheDocument()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('CEJ')
        expect(alerteSetter).not.toHaveBeenCalled()
        expect(mockRefresh).not.toHaveBeenCalled()
      })

      it("retire l'erreur quand un nouvel essai de changement de dispositif réussit", async () => {
        // Given
        ;(modifierDispositif as jest.Mock).mockRejectedValueOnce(
          new Error('Forbidden')
        )
        await changerEnPaceaParErreur()

        // When
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )
        await changerEnPaceaParErreur()

        // Then
        expect(
          screen.queryByRole('alert', {
            name: 'Une erreur est survenue lors du changement de dispositif. Veuillez réessayer.',
          })
        ).not.toBeInTheDocument()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('PACEA')
      })

      describe('bandeau de succès', () => {
        it('affiche un bandeau de succès PACEA après un changement CEJ -> PACEA (erreur)', async () => {
          // When
          await userEvent.click(
            screen.getByRole('radio', {
              name: 'Le dispositif CEJ a été sélectionné par erreur',
            })
          )
          await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
          await userEvent.click(
            screen.getByRole('button', {
              name: 'Confirmer le passage du bénéficiaire en PACEA',
            })
          )

          // Then
          expect(alerteSetter).toHaveBeenCalledWith(
            AlerteParam.changementDispositif,
            'PACEA'
          )
        })

        it("affiche un bandeau de succès PACEA après un changement CEJ -> PACEA (fin d'accompagnement)", async () => {
          // When
          await userEvent.click(
            screen.getByRole('radio', {
              name: "Fin d'un accompagnement CEJ et poursuite en PACEA",
            })
          )
          await userEvent.selectOptions(
            screen.getByRole('combobox', {
              name: /Motif de fin d'accompagnement/,
            }),
            'Emploi durable (plus de 6 mois)'
          )
          await userEvent.type(
            screen.getByLabelText(/Date de fin d'accompagnement/),
            '2024-06-01'
          )
          await userEvent.click(
            screen.getByRole('button', {
              name: 'Confirmer le passage du bénéficiaire en PACEA',
            })
          )

          // Then
          expect(alerteSetter).toHaveBeenCalledWith(
            AlerteParam.changementDispositif,
            'PACEA'
          )
        })
      })
    })

    describe('changement de dispositif sans la fonctionnalité Autre active', () => {
      beforeEach(async () => {
        // Given
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: jest.fn(),
        })
        ;(modifierDispositif as jest.Mock).mockResolvedValue(undefined)
        ;(getMotifsSuppression as jest.Mock).mockResolvedValue(
          desMotifsDeSuppression()
        )
        await renderFicheJeuneMilo({ fonctionnalites: [] })

        // When
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )
      })

      it('propose quand même Autre', () => {
        // Then
        expect(
          screen.getByRole('radio', {
            name: "Fin d'un accompagnement CEJ et poursuite en Autre",
          })
        ).toBeInTheDocument()
      })
    })

    describe('texte du bandeau dans le DOM', () => {
      it('affiche le texte du bandeau après un changement CEJ -> PACEA', async () => {
        // Given
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: jest.fn(),
        })
        ;(modifierDispositif as jest.Mock).mockResolvedValue(undefined)
        ;(getMotifsSuppression as jest.Mock).mockResolvedValue(
          desMotifsDeSuppression()
        )
        await renderFicheJeuneMilo({
          dispositif: 'CEJ',
          withAlerteDisplayer: true,
        })

        // When
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        await waitFor(() =>
          expect(
            screen.getByText(
              /Ce bénéficiaire est bien passé en accompagnement PACEA/
            )
          ).toBeInTheDocument()
        )
      })

      it('affiche le texte du bandeau après un changement PACEA -> CEJ', async () => {
        // Given
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: jest.fn(),
        })
        ;(modifierDispositif as jest.Mock).mockResolvedValue(undefined)
        ;(getMotifsSuppression as jest.Mock).mockResolvedValue(
          desMotifsDeSuppression()
        )
        await renderFicheJeuneMilo({
          dispositif: 'PACEA',
          withAlerteDisplayer: true,
        })

        // When
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif PACEA a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'CEJ' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en CEJ',
          })
        )

        // Then
        await waitFor(() =>
          expect(
            screen.getByText(
              /Ce bénéficiaire est bien passé en accompagnement CEJ/
            )
          ).toBeInTheDocument()
        )
      })
    })

    describe('rechargement du dispositif', () => {
      it('change le dispositif de CEJ vers PACEA et voir que le compteur de heure est desactivé', async () => {
        // Given
        const mockRefreshLocal = jest.fn()
        ;(useRouter as jest.Mock).mockReturnValue({
          replace: jest.fn(),
          refresh: mockRefreshLocal,
        })
        ;(modifierDispositif as jest.Mock).mockResolvedValue(undefined)

        await renderFicheJeuneMilo({
          peuVoirLeComptageDesHeures: true,
          dispositif: 'CEJ',
          lastActivity: '2023-04-12T05:42:07.756Z',
          withAlerteDisplayer: true,
        })
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('CEJ')

        const switchElement = await screen.findByRole('switch', {
          name: /Afficher le compteur à votre bénéficiaire/,
        })
        expect(switchElement).toBeChecked()
        ;(getMotifsSuppression as jest.Mock).mockResolvedValue(
          desMotifsDeSuppression()
        )
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Changer le bénéficiaire de dispositif',
          })
        )

        // When
        await userEvent.click(
          screen.getByRole('radio', {
            name: 'Le dispositif CEJ a été sélectionné par erreur',
          })
        )
        await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
        await userEvent.click(
          screen.getByRole('button', {
            name: 'Confirmer le passage du bénéficiaire en PACEA',
          })
        )

        // Then
        expect(modifierDispositif).toHaveBeenCalledWith(
          'id-beneficiaire-1',
          'PACEA'
        )
        expect(mockRefreshLocal).toHaveBeenCalled()
        expect(getByDescriptionTerm('Dispositif')).toHaveTextContent('PACEA')

        await waitFor(() =>
          expect(
            screen.queryByRole('switch', {
              name: /Afficher le compteur à votre bénéficiaire/,
            })
          ).not.toBeInTheDocument()
        )
        expect(
          screen.getByText(
            /Ce bénéficiaire est bien passé en accompagnement PACEA/
          )
        ).toBeInTheDocument()
      })
    })

    describe("quand le compte du bénéficiaire n'est pas activé", () => {
      beforeEach(() => {
        localStorage.clear()
      })

      it('affiche un message', async () => {
        // When
        await renderFicheJeuneMilo({ lastActivity: undefined })

        // Then
        expect(
          screen.getByText(
            /Ce bénéficiaire ne s’est pas encore connecté à l’application et ne pourra pas échanger de messages avec vous./
          )
        ).toBeInTheDocument()
        expect(
          screen.getByText(
            /Le lien d’activation que le bénéficiaire a reçu n’est valable que 24h./
          )
        ).toBeInTheDocument()
        expect(
          screen.getByText(
            /Si le délai est dépassé ou si votre bénéficiaire n’a pas reçu l’email d’activation, vous pouvez lui renvoyer./
          )
        ).toBeInTheDocument()
        expect(
          screen.getByRole('button', { name: 'Renvoyer l’email d’activation' })
        ).toBeInTheDocument()
      })

      describe("quand l'envoi de l'email d'activation échoue", () => {
        it('affiche une erreur', async () => {
          // Given
          ;(renvoyerEmailActivation as jest.Mock).mockRejectedValue({
            message: 'Aucun compte trouvé pour ce bénéficiaire',
          })
          const conseiller = unConseiller()
          const beneficiaire = unDetailBeneficiaire({ id: 'id-beneficiaire-1' })

          // When
          await renderFicheJeuneMilo({ lastActivity: undefined })

          // Then
          const renvoyerEmailButton = screen.getByRole('button', {
            name: 'Renvoyer l’email d’activation',
          })
          expect(renvoyerEmailButton).toBeInTheDocument()
          await userEvent.click(renvoyerEmailButton)

          expect(renvoyerEmailActivation).toHaveBeenCalledWith(
            conseiller.id,
            beneficiaire.id
          )
          expect(
            screen.getByText(
              /Une erreur est survenue lors du renvoi d’email d’activation. Veuillez réessayer ultérieurement./
            )
          ).toBeInTheDocument()
        })
      })

      it("permet de renvoyer l'email d'activation", async () => {
        // Given
        await renderFicheJeuneMilo({ lastActivity: undefined })

        // When
        ;(renvoyerEmailActivation as jest.Mock).mockResolvedValue(undefined)
        const conseiller = unConseiller()
        const beneficiaire = unDetailBeneficiaire({ id: 'id-beneficiaire-1' })

        // Then
        const renvoyerEmailButton = screen.getByRole('button', {
          name: 'Renvoyer l’email d’activation',
        })
        expect(renvoyerEmailButton).toBeInTheDocument()
        await userEvent.click(renvoyerEmailButton)

        expect(renvoyerEmailActivation).toHaveBeenCalledWith(
          conseiller.id,
          beneficiaire.id
        )
        expect(
          screen.getByText(
            /L’email d’activation a été envoyé à l’adresse du bénéficiaire./
          )
        ).toBeInTheDocument()
        expect(renvoyerEmailButton).toBeDisabled()
        expect(
          screen.getByText('Le dernier renvoi date de moins de 24h.')
        ).toBeInTheDocument()
      })

      it('affiche un message dédié quand aucun compte i-milo ne correspond', async () => {
        // Given
        ;(renvoyerEmailActivation as jest.Mock).mockRejectedValue(
          new ApiError(404, 'refus i-milo')
        )
        await renderFicheJeuneMilo({ lastActivity: undefined })

        // When
        await userEvent.click(
          screen.getByRole('button', { name: 'Renvoyer l’email d’activation' })
        )

        // Then
        expect(
          screen.getByText(
            'Aucun compte n’existe pour cette adresse e-mail. Veuillez vérifier les informations ou recréer le compte.'
          )
        ).toBeInTheDocument()
      })

      it("n'affiche le bouton de renvoi que dans le bandeau", async () => {
        // When
        await renderFicheJeuneMilo({ lastActivity: undefined })

        // Then
        expect(
          screen.getAllByRole('button', {
            name: 'Renvoyer l’email d’activation',
          })
        ).toHaveLength(1)
      })
    })

    describe('quand le compte du bénéficiaire est activé', () => {
      const lastActivity = '2023-04-12T05:42:07.756Z'

      beforeEach(() => {
        localStorage.clear()
      })

      it('permet toujours de renvoyer l’email d’activation, avec une infobulle', async () => {
        // When
        await renderFicheJeuneMilo({ lastActivity })

        // Then
        expect(
          screen.queryByText(
            /Ce bénéficiaire ne s’est pas encore connecté à l’application/
          )
        ).not.toBeInTheDocument()
        const renvoyerEmailButton = screen.getByRole('button', {
          name: 'Renvoyer l’email d’activation',
        })
        expect(renvoyerEmailButton).toHaveAccessibleDescription(
          'Si votre jeune n’a pas reçu l’email d’activation ou si le lien a expiré (il n’est valable que 24 h), vous pouvez le lui renvoyer, afin qu’il définisse son mot de passe.'
        )
        expect(screen.getByRole('tooltip', { hidden: true })).not.toBeVisible()
      })

      it('a11y', async () => {
        // When
        const container = await renderFicheJeuneMilo({ lastActivity })

        // Then
        let results: AxeResults
        await act(async () => {
          results = await axe(container)
        })
        expect(results!).toHaveNoViolations()
      })

      it('affiche l’infobulle au survol', async () => {
        // Given
        await renderFicheJeuneMilo({ lastActivity })

        // When
        await userEvent.hover(
          screen.getByRole('button', {
            name: 'À propos du renvoi de l’email d’activation',
          })
        )

        // Then
        expect(screen.getByRole('tooltip')).toBeVisible()
      })

      it('renvoie l’email d’activation', async () => {
        // Given
        ;(renvoyerEmailActivation as jest.Mock).mockResolvedValue(undefined)
        const alerteSetter = jest.fn()
        await renderFicheJeuneMilo({ lastActivity, alerteSetter })
        const renvoyerEmailButton = screen.getByRole('button', {
          name: 'Renvoyer l’email d’activation',
        })

        // When
        await userEvent.click(renvoyerEmailButton)

        // Then
        expect(renvoyerEmailActivation).toHaveBeenCalledWith(
          unConseiller().id,
          'id-beneficiaire-1'
        )
        expect(alerteSetter).toHaveBeenCalledWith(
          AlerteParam.renvoiEmailActivation
        )
        expect(renvoyerEmailButton).toBeDisabled()
        expect(
          screen.getByText('Le dernier renvoi date de moins de 24h.')
        ).toBeInTheDocument()
      })

      it('affiche une erreur quand le renvoi échoue', async () => {
        // Given
        ;(renvoyerEmailActivation as jest.Mock).mockRejectedValue(
          new Error('erreur i-milo')
        )
        await renderFicheJeuneMilo({ lastActivity })

        // When
        await userEvent.click(
          screen.getByRole('button', { name: 'Renvoyer l’email d’activation' })
        )

        // Then
        expect(
          screen.getByText(
            /Une erreur est survenue lors du renvoi d’email d’activation. Veuillez réessayer ultérieurement./
          )
        ).toBeInTheDocument()
        expect(
          screen.getByRole('button', { name: 'Renvoyer l’email d’activation' })
        ).toBeEnabled()
      })

      it.each([
        [
          404,
          'Aucun compte n’existe pour cette adresse e-mail. Veuillez vérifier les informations ou recréer le compte.',
        ],
        [403, 'Vous n’avez pas le droit d’effectuer cette action.'],
      ])(
        'affiche un message dédié quand le renvoi est refusé en %i',
        async (statusCode, message) => {
          // Given
          ;(renvoyerEmailActivation as jest.Mock).mockRejectedValue(
            new ApiError(statusCode, 'refus i-milo')
          )
          await renderFicheJeuneMilo({ lastActivity })

          // When
          await userEvent.click(
            screen.getByRole('button', {
              name: 'Renvoyer l’email d’activation',
            })
          )

          // Then
          expect(screen.getByText(message)).toBeInTheDocument()
          expect(
            screen.queryByText(/Une erreur est survenue lors du renvoi/)
          ).not.toBeInTheDocument()
        }
      )
    })

    describe('quand la structure du bénéficiaire est différente du conseiller', () => {
      it('affiche un message', async () => {
        // When
        await renderFicheJeuneMilo({ structureDifferente: true })

        // Then
        expect(
          screen.getByText(
            /Ce bénéficiaire est rattaché à une Mission Locale différente de la vôtre./
          )
        ).toBeInTheDocument()
      })
    })
  })

  describe('pour les conseillers non Milo', () => {
    it('a11y', async () => {
      let results: AxeResults
      const container = await renderFicheJeuneNonMilo()

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('n’affiche pas les onglets agenda, actions et rdv', async () => {
      // When
      await renderFicheJeuneNonMilo()

      // Then
      expect(() => screen.getByText('Agenda')).toThrow()
      expect(() => screen.getByText('Actions')).toThrow()
      expect(() => screen.getByText('Rendez-vous')).toThrow()
    })

    it('affiche le suivi des offres si le bénéficiaire a accepté le partage', async () => {
      // When
      await renderFicheJeuneNonMilo()

      // Then
      expect(screen.getByText('Suivi des offres')).toBeInTheDocument()
    })

    it('affiche le récapitulatif des favoris si le bénéficiaire a refusé le partage', async () => {
      //When
      await renderFicheJeuneNonMilo({
        autorisePartageFavoris: false,
        ongletInitial: 'favoris',
      })

      // Then
      expect(screen.getByText(/Emplois/)).toBeInTheDocument()
      expect(screen.getByText(/Alternances/)).toBeInTheDocument()
      expect(screen.getByText(/Services civiques/)).toBeInTheDocument()
      expect(screen.getByText(/Immersions/)).toBeInTheDocument()
      expect(screen.getByText(/Alertes/)).toBeInTheDocument()
    })

    describe('quand le compte du bénéficiaire n’est pas activé', () => {
      it('affiche un message', async () => {
        // When
        await renderWithContexts(
          <FicheBeneficiairePage
            estMilo={true}
            beneficiaire={unDetailBeneficiaire({ lastActivity: undefined })}
            historiqueConseillers={[]}
            rdvs={[]}
            categoriesActions={desCategories()}
            ongletInitial='actions'
          />
        )

        // Then
        expect(
          screen.getByText(
            /Ce bénéficiaire ne s’est pas encore connecté à l’application/
          )
        ).toBeInTheDocument()
        expect(() =>
          screen.getByText(
            /Le lien d’activation envoyé par i-milo sur l'adresse e-mail du jeune n’est valable que 24h/
          )
        ).toThrow()
      })
    })
  })

  describe('pour les conseillers départementaux', () => {
    beforeEach(() => {
      jest
        .spyOn(DateTime, 'now')
        .mockReturnValue(DateTime.fromISO('2024-09-25T12:00:00.000+02:00'))
      ;(getDemarchesBeneficiaireClientSide as jest.Mock).mockResolvedValue({
        data: uneListeDeDemarches(),
        isState: false,
      })
    })

    it('affiche en retard une démarche à faire dont l’échéance est dépassée', async () => {
      // Given
      ;(getDemarchesBeneficiaireClientSide as jest.Mock).mockResolvedValue({
        data: [
          uneDemarche({
            statut: StatutDemarche.A_FAIRE,
            dateFin: '2024-09-20T17:30:07.756Z',
          }),
        ],
        isStale: false,
      })

      // When
      await renderFicheJeuneNonMilo({
        demarches: { data: [], isStale: false },
        structure: 'CONSEIL_DEPT',
        ongletInitial: 'demarches',
      })

      // Then
      expect(
        screen.getByRole('row', {
          name: /Réalisation d’entretiens d’embauche 20 septembre 2024 Mes candidatures En retard Voir le détail/,
        })
      ).toBeInTheDocument()
    })

    it('affiche le tableau des démarches', async () => {
      // When
      await renderFicheJeuneNonMilo({
        demarches: { data: [uneDemarche()], isStale: false },
        structure: 'CONSEIL_DEPT',
        ongletInitial: 'demarches',
      })

      // Then
      expect(screen.getByRole('tab', { name: /Démarches/ })).toBeInTheDocument()
      expect(
        screen.getByRole('table', {
          name: 'Liste des démarches de Kenji Jirac',
        })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('row', {
          name: /Réalisation d’entretiens d’embauche 30 septembre 2024 Mes candidatures En cours Voir le détail/,
        })
      ).toBeInTheDocument()
    })

    it('affiche un message pour des démarches pas fraiches', async () => {
      //When
      await renderFicheJeuneNonMilo({
        structure: 'CONSEIL_DEPT',
        demarches: { data: uneListeDeDemarches(), isStale: true },
      })

      //Then
      expect(
        screen.getByText(
          'Les démarches récupérées pour ce bénéficiaire ne sont peut-être pas à jour.'
        )
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'Vous pouvez lui demander de se reconnecter à son application puis rafraîchir votre page.'
        )
      ).toBeInTheDocument()
    })

    it('affiche un message pour des démarches en erreur', async () => {
      //When
      await renderFicheJeuneNonMilo({
        structure: 'CONSEIL_DEPT',
        demarches: null,
      })

      //Then
      expect(
        screen.getByText(
          'La récupération des démarches de ce bénéficiaire a échoué.'
        )
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'Vous pouvez lui demander de se reconnecter à son application puis rafraîchir votre page.'
        )
      ).toBeInTheDocument()
    })
  })
})

async function changerEnPaceaParErreur() {
  await userEvent.click(
    screen.getByRole('radio', {
      name: 'Le dispositif CEJ a été sélectionné par erreur',
    })
  )
  await userEvent.click(screen.getByRole('radio', { name: 'PACEA' }))
  await userEvent.click(
    screen.getByRole('button', {
      name: 'Confirmer le passage du bénéficiaire en PACEA',
    })
  )
}

async function renderFicheJeuneMilo({
  lastActivity,
  structureDifferente,
  situation,
  peuVoirLeComptageDesHeures,
  dispositif,
  alerteSetter,
  withAlerteDisplayer,
  fonctionnalites = [Fonctionnalite.DISPOSITIF_AUTRE],
}: {
  lastActivity?: string
  structureDifferente?: boolean
  situation?: CategorieSituation
  peuVoirLeComptageDesHeures?: boolean
  dispositif?: string
  alerteSetter?: jest.Mock
  withAlerteDisplayer?: boolean
  fonctionnalites?: string[]
} = {}): Promise<HTMLElement> {
  const beneficiaire = unDetailBeneficiaire({
    lastActivity,
    situationCourante: situation ?? CategorieSituation.SANS_SITUATION,
    ...(peuVoirLeComptageDesHeures !== undefined && {
      peutVoirLeComptageDesHeures: peuVoirLeComptageDesHeures,
    }),
    ...(dispositif !== undefined && { dispositif }),
  })

  const page = (
    <FicheBeneficiairePage
      estMilo={true}
      beneficiaire={beneficiaire}
      historiqueConseillers={[]}
      rdvs={[]}
      categoriesActions={desCategories()}
      ongletInitial='actions'
      fonctionnalites={fonctionnalites}
    />
  )

  const { container } = await renderWithContexts(
    withAlerteDisplayer ? (
      <>
        <AlerteDisplayer />
        {page}
      </>
    ) : (
      page
    ),
    {
      customConseiller: {
        agence: { id: 'id-structure-meaux', nom: 'Agence de Meaux' },
        structure: structureMilo,
        structureMilo: structureDifferente
          ? {
              nom: 'Mission locale',
              id: 'id-structure-differente',
            }
          : undefined,
      },
      ...(alerteSetter && { customAlerte: { setter: alerteSetter } }),
    }
  )

  return container!
}

async function renderFicheJeuneNonMilo({
  autorisePartageFavoris,
  structure,
  demarches,
  ongletInitial,
}: {
  autorisePartageFavoris?: boolean
  demarches?: { data: Demarche[]; isStale: boolean } | null
  structure?: Structure
  ongletInitial?: string
} = {}): Promise<HTMLElement> {
  const { container } = await renderWithContexts(
    <FicheBeneficiairePage
      estMilo={false}
      beneficiaire={unDetailBeneficiaire()}
      historiqueConseillers={[]}
      ongletInitial={ongletInitial ?? 'offres'}
      metadonneesFavoris={uneMetadonneeFavoris({
        autoriseLePartage: autorisePartageFavoris ?? true,
      })}
      favorisOffres={uneListeDOffres()}
      demarches={demarches}
    />,
    {
      customConseiller: {
        structure: structure ?? structureFTCej,
      },
    }
  )

  return container!
}
