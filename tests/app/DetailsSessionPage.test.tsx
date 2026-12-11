import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxeResults } from 'axe-core'
import { axe } from 'jest-axe'
import { DateTime } from 'luxon'
import { useRouter } from 'next/navigation'

import DetailsSessionPage from 'app/(connected)/(with-sidebar)/(without-chat)/agenda/sessions/[idSession]/DetailsSessionPage'
import { uneBaseBeneficiaire } from 'fixtures/beneficiaire'
import { unDetailSession } from 'fixtures/session'
import {
  BeneficiaireEtablissement,
  CategorieSituation,
} from 'interfaces/beneficiaire'
import { StatutEvenement } from 'interfaces/evenement'
import { Session } from 'interfaces/session'
import {
  changerInscriptionsSession,
  configurerSession,
} from 'services/sessions.service'
import getByDescriptionTerm from 'tests/querySelector'
import renderWithContexts from 'tests/renderWithContexts'

jest.mock('services/conseiller.service')
jest.mock('components/ModalContainer')
jest.mock('services/beneficiaires.service')
jest.mock('services/sessions.service')

describe('Détails Session Page Client', () => {
  let container: HTMLElement

  beforeEach(async () => {
    ;(configurerSession as jest.Mock).mockResolvedValue(undefined)
  })

  describe('contenu', () => {
    let session: Session
    beforeEach(async () => {
      // Given
      session = unDetailSession()
      session.session.dateMaxInscription = '2023-06-17'

      // When
      ;({ container } = await renderWithContexts(
        <DetailsSessionPage
          session={session}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('affiche un encart d’information pour la modification sur i-milo', () => {
      expect(
        screen.getByText('Pour modifier la session, rendez-vous sur i-milo.')
      ).toBeInTheDocument()
    })

    it('affiche les détails de l’offre', () => {
      // Then
      expect(screen.getByText('Informations offre')).toBeInTheDocument()
      expect(getByDescriptionTerm('Titre :')).toHaveTextContent(
        session.offre.titre
      )
      expect(getByDescriptionTerm('Type :')).toHaveTextContent(
        session.offre.type
      )
      expect(getByDescriptionTerm('Thème :')).toHaveTextContent(
        session.offre.theme
      )
      expect(getByDescriptionTerm('Description :')).toHaveTextContent(
        session.offre.description!
      )
      expect(getByDescriptionTerm('Partenaire :')).toHaveTextContent(
        session.offre.partenaire!
      )
    })

    it('affiche les détails de la session', () => {
      // Then
      expect(screen.getByText('Informations session')).toBeInTheDocument()
      expect(getByDescriptionTerm('Nom :')).toHaveTextContent(
        session.session.nom
      )
      expect(getByDescriptionTerm('Début :')).toHaveTextContent(
        DateTime.fromISO(session.session.dateHeureDebut).toFormat(
          `dd/MM/yyyy 'à' HH':'mm`
        )
      )
      expect(getByDescriptionTerm('Fin :')).toHaveTextContent(
        DateTime.fromISO(session.session.dateHeureFin).toFormat(
          `dd/MM/yyyy 'à' HH':'mm`
        )
      )
      expect(
        getByDescriptionTerm("Date limite d'inscription :")
      ).toHaveTextContent(
        DateTime.fromISO(session.session.dateMaxInscription!).toFormat(
          'dd/MM/yyyy'
        )
      )
      expect(getByDescriptionTerm('Animateur :')).toHaveTextContent(
        session.session.animateur!
      )
      expect(getByDescriptionTerm('Lieu :')).toHaveTextContent(
        session.session.lieu
      )
      expect(getByDescriptionTerm('Commentaire :')).toHaveTextContent(
        session.session.commentaire!
      )
    })
  })

  describe('permet de gérer la visibilité de la session', () => {
    const sessionInvisible = unDetailSession({
      session: {
        ...unDetailSession().session,
        estVisible: false,
        autoinscription: false,
        autodesinscription: false,
      },
    })

    it('affiche un switch dont la valeur est celle de la visibilité de la session', async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={sessionInvisible}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )
      const toggleVisibiliteSession = getToggleVisibiliteSession()

      // Then
      expect(toggleVisibiliteSession).not.toBeChecked()
    })

    it('affiche un switch dont la valeur correspond à la visibilité de la session', async () => {
      // Given
      const sessionVisible = unDetailSession()

      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={sessionVisible}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )
      const toggleVisibiliteSession = getToggleVisibiliteSession()

      // Then
      expect(toggleVisibiliteSession).toBeChecked()
    })

    describe('au clic sur le switch', () => {
      it('change la visibilité', async () => {
        // Given
        await renderWithContexts(
          <DetailsSessionPage
            session={sessionInvisible}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )
        const toggleVisibiliteSession = getToggleVisibiliteSession()

        // When
        await userEvent.click(toggleVisibiliteSession)

        // Then
        expect(configurerSession).toHaveBeenCalledWith('session-1', {
          estVisible: true,
          autoinscription: false,
          autodesinscription: false,
        })
        expect(toggleVisibiliteSession).toBeChecked()
      })

      it('désactive l’auto-inscription et l’auto-désinscription quand on désactive la visibilité', async () => {
        // Given
        await renderWithContexts(
          <DetailsSessionPage
            session={unDetailSession({
              session: {
                ...unDetailSession().session,
                estVisible: true,
                autoinscription: true,
                autodesinscription: true,
              },
            })}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )
        const toggleVisibiliteSession = getToggleVisibiliteSession()
        const toggleAutoinscription = getToggleAutoinscriptionSession()
        const toggleAutodesinscription = getToggleAutodesinscriptionSession()

        // When
        await userEvent.click(toggleVisibiliteSession)

        // Then
        expect(configurerSession).toHaveBeenCalledWith('session-1', {
          estVisible: false,
          autoinscription: false,
          autodesinscription: false,
        })
        expect(toggleVisibiliteSession).not.toBeChecked()
        expect(toggleAutoinscription).not.toBeChecked()
        expect(toggleAutodesinscription).not.toBeChecked()
      })
    })
  })

  describe('permet de gérer l’auto-inscription et désinscription des bénéficiaires à la session', () => {
    const sessionOnPeutPasSAutoinscrire = unDetailSession({
      session: {
        ...unDetailSession().session,
        estVisible: false,
        autoinscription: false,
        autodesinscription: false,
      },
    })
    const sessionOnPeutSAutoinscrireEtDesinscrire = unDetailSession({
      session: {
        ...unDetailSession().session,
        estVisible: true,
        autoinscription: true,
        autodesinscription: true,
      },
    })

    it('affiche un switch désactivé par défaut', async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={sessionOnPeutPasSAutoinscrire}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )
      const toggleAutoinscription = getToggleAutoinscriptionSession()
      const toggleAutodesinscription = getToggleAutodesinscriptionSession()

      // Then
      expect(toggleAutoinscription).not.toBeChecked()
      expect(toggleAutodesinscription).not.toBeChecked()
    })

    it('affiche deux switch dont leur valeur correspond à la possibilité de s’autoinscrire/se désinscrire à la session', async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={sessionOnPeutSAutoinscrireEtDesinscrire}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )
      const toggleAutoinscription = getToggleAutoinscriptionSession()
      const toggleAutodesinscription = getToggleAutodesinscriptionSession()

      // Then
      expect(toggleAutoinscription).toBeChecked()
      expect(toggleAutodesinscription).toBeChecked()
    })

    it("affiche un message d'information si l'auto-inscription est activée", async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={unDetailSession({
            session: {
              ...unDetailSession().session,
              estVisible: true,
              autoinscription: true,
              autodesinscription: false,
            },
          })}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )

      // Then
      expect(
        screen.queryByRole('status', {
          name: 'En activant l’auto‑inscription ou la désinscription, vous autorisez l’enregistrement de cette information dans i‑Milo',
        })
      ).toBeInTheDocument()
    })

    it("affiche un message d'information si l'auto-désinscription est activée", async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={unDetailSession({
            session: {
              ...unDetailSession().session,
              estVisible: true,
              autoinscription: true,
              autodesinscription: true,
            },
          })}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )

      // Then
      expect(
        screen.queryByRole('status', {
          name: 'En activant l’auto‑inscription ou la désinscription, vous autorisez l’enregistrement de cette information dans i‑Milo',
        })
      ).toBeInTheDocument()
    })

    it("n'affiche pas de message d'information si l'auto-inscription est désactivée", async () => {
      // When
      await renderWithContexts(
        <DetailsSessionPage
          session={unDetailSession({
            session: {
              ...unDetailSession().session,
              estVisible: true,
              autoinscription: false,
              autodesinscription: false,
            },
          })}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )

      // Then
      expect(
        screen.queryByRole('status', {
          name: 'En activant l’auto‑inscription ou la désinscription, vous autorisez l’enregistrement de cette information dans i‑Milo',
        })
      ).not.toBeInTheDocument()
    })

    describe('au clic sur les switchs', () => {
      it("active l’auto-inscription et la visibilité au clic sur le switch d'auto-inscription", async () => {
        // Given
        await renderWithContexts(
          <DetailsSessionPage
            session={sessionOnPeutPasSAutoinscrire}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )
        const toggleAutoinscription = getToggleAutoinscriptionSession()
        const toggleVisibilite = getToggleVisibiliteSession()
        const toggleAutodesinscription = getToggleAutodesinscriptionSession()

        // When
        await userEvent.click(toggleAutoinscription)

        // Then
        expect(configurerSession).toHaveBeenCalledWith('session-1', {
          autoinscription: true,
          estVisible: true,
          autodesinscription: false,
        })
        expect(toggleAutoinscription).toBeChecked()
        expect(toggleVisibilite).toBeChecked()
        expect(toggleAutodesinscription).not.toBeChecked()
      })
      it("active l'auto-désinscription, l'auto-inscription et la visibilité au clic sur le switch d'auto-désinscription", async () => {
        // Given
        await renderWithContexts(
          <DetailsSessionPage
            session={sessionOnPeutPasSAutoinscrire}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )
        const toggleAutoinscription = getToggleAutoinscriptionSession()
        const toggleVisibilite = getToggleVisibiliteSession()
        const toggleAutodesinscription = getToggleAutodesinscriptionSession()

        // When
        await userEvent.click(toggleAutodesinscription)

        // Then
        expect(configurerSession).toHaveBeenCalledWith('session-1', {
          autoinscription: true,
          estVisible: true,
          autodesinscription: true,
        })
        expect(toggleAutoinscription).toBeChecked()
        expect(toggleVisibilite).toBeChecked()
        expect(toggleAutodesinscription).toBeChecked()
      })
      it("désactive l'auto-désinscription quand on désactive l'auto-inscription", async () => {
        // Given
        await renderWithContexts(
          <DetailsSessionPage
            session={sessionOnPeutSAutoinscrireEtDesinscrire}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )
        const toggleAutoinscription = getToggleAutoinscriptionSession()
        const toggleVisibilite = getToggleVisibiliteSession()
        const toggleAutodesinscription = getToggleAutodesinscriptionSession()

        // When
        await userEvent.click(toggleAutoinscription)

        // Then
        expect(configurerSession).toHaveBeenCalledWith('session-1', {
          autoinscription: false,
          estVisible: true,
          autodesinscription: false,
        })
        expect(toggleAutoinscription).not.toBeChecked()
        expect(toggleVisibilite).toBeChecked()
        expect(toggleAutodesinscription).not.toBeChecked()
      })
    })
  })

  describe('permet de gérer la liste des inscrits', () => {
    let beneficaires: BeneficiaireEtablissement[]
    beforeEach(async () => {
      // Given
      beneficaires = [
        {
          base: uneBaseBeneficiaire({
            id: 'id-beneficiaire-1',
            prenom: 'Harry',
            nom: 'Beau',
          }),
          referent: {
            id: 'id-conseiller-1',
            nom: 'Le Calamar',
            prenom: 'Carlo',
          },
          situation: CategorieSituation.EMPLOI,
          dateDerniereActivite: '2023-03-01T14:11:38.040Z',
        },
        {
          base: uneBaseBeneficiaire({
            id: 'id-beneficiaire-2',
            prenom: 'Octo',
            nom: 'Puce',
          }),
          referent: {
            id: 'id-conseiller-1',
            nom: 'Le Calamar',
            prenom: 'Carlo',
          },
          situation: CategorieSituation.EMPLOI,
          dateDerniereActivite: '2023-03-01T14:11:38.040Z',
        },
        {
          base: uneBaseBeneficiaire({
            id: 'id-beneficiaire-3',
            prenom: 'Maggy',
            nom: 'Carpe',
          }),
          referent: {
            id: 'id-conseiller-1',
            nom: 'Le Calamar',
            prenom: 'Carlo',
          },
          situation: CategorieSituation.EMPLOI,
          dateDerniereActivite: '2023-03-01T14:11:38.040Z',
        },
        {
          base: uneBaseBeneficiaire({
            id: 'id-beneficiaire-4',
            prenom: 'Tom',
            nom: 'Sawyer',
          }),
          referent: {
            id: 'id-conseiller-1',
            nom: 'Le Calamar',
            prenom: 'Carlo',
          },
          situation: CategorieSituation.EMPLOI,
          dateDerniereActivite: '2023-03-01T14:11:38.040Z',
        },
      ]
    })

    describe('contenu', () => {
      beforeEach(async () => {
        const session = unDetailSession({
          session: {
            ...unDetailSession().session,
            dateMaxInscription: DateTime.now().plus({ days: 1 }).toString(),
          },
          inscriptions: [
            {
              idJeune: 'id-beneficiaire-3',
              nom: 'Carpe',
              prenom: 'Maggy',
              statut: 'REFUS_JEUNE',
            },
            {
              idJeune: 'id-beneficiaire-2',
              nom: 'Puce',
              prenom: 'Octo',
              statut: 'REFUS_TIERS',
            },
            {
              idJeune: 'id-beneficiaire-1',
              nom: 'Beau',
              prenom: 'Harry',
              statut: 'INSCRIT',
            },
          ],
        })

        await renderWithContexts(
          <DetailsSessionPage
            session={session}
            beneficiairesStructureMilo={beneficaires}
            returnTo='whatever'
          />
        )
      })

      it('affiche la liste des inscrits', () => {
        // Given
        const listeInscrits = within(
          screen.getByRole('list', {
            name: 'Bénéficiaires inscrits',
          })
        ).getAllByRole('listitem')

        // Then
        expect(
          within(listeInscrits[0]).getByText('Maggy Carpe')
        ).toBeInTheDocument()
        expect(
          within(listeInscrits[0]).getByText('Refus jeune')
        ).toBeInTheDocument()
        expect(
          within(listeInscrits[1]).getByText('Refus tiers')
        ).toBeInTheDocument()
        expect(
          within(listeInscrits[2]).getByText('Inscrit')
        ).toBeInTheDocument()
      })

      it('permet d’ajouter un bénéficiaire à la liste des inscrits', async () => {
        //Given
        const beneficiaireInput = screen.getByRole('combobox', {
          name: /Recherchez et ajoutez un ou plusieurs bénéficiaires/,
        })

        //When
        await userEvent.type(beneficiaireInput, 'Tom Sawyer')

        //Then
        expect(
          screen.getByLabelText('Désinscrire Tom Sawyer')
        ).toBeInTheDocument()
      })

      it('affiche les boutons de fin de formulaire', () => {
        expect(
          screen.getByRole('link', {
            name: /Annuler/,
          })
        ).toBeInTheDocument()

        expect(
          screen.getByRole('button', {
            name: /Enregistrer les modifications/,
          })
        ).toBeInTheDocument()
      })
    })

    describe('au clic sur le bouton d’enregistrement', () => {
      it('appelle la méthode changerInscriptionsSession', async () => {
        //Given
        ;(useRouter as jest.Mock).mockReturnValue({
          push: jest.fn(),
          refresh: jest.fn(),
        })
        ;(changerInscriptionsSession as jest.Mock).mockResolvedValue([])

        const session = unDetailSession({
          session: {
            ...unDetailSession().session,
            dateMaxInscription: DateTime.now().plus({ days: 1 }).toString(),
          },
          inscriptions: [
            {
              idJeune: 'id-beneficiaire-1',
              nom: 'Beau',
              prenom: 'Harry',
              statut: 'INSCRIT',
            },
          ],
        })

        await renderWithContexts(
          <DetailsSessionPage
            session={session}
            beneficiairesStructureMilo={beneficaires}
            returnTo='whatever'
          />
        )
        const beneficiaireInput = screen.getByRole('combobox', {
          name: /Recherchez et ajoutez un ou plusieurs bénéficiaires/,
        })
        const enregistrerBtn = screen.getByRole('button', {
          name: /Enregistrer les modifications/,
        })

        //When
        await userEvent.type(beneficiaireInput, 'Octo Puce')
        await userEvent.click(enregistrerBtn)

        //Then
        expect(changerInscriptionsSession).toHaveBeenCalledWith('session-1', [
          {
            commentaire: undefined,
            idJeune: 'id-beneficiaire-2',
            statut: 'INSCRIT',
          },
          {
            commentaire: undefined,
            idJeune: 'id-beneficiaire-1',
            statut: 'INSCRIT',
          },
        ])
      })

      describe('quand des bénéficiaires sont en conflit d’horaire', () => {
        let push: jest.Mock
        let refresh: jest.Mock

        beforeEach(async () => {
          // Given
          push = jest.fn()
          refresh = jest.fn()
          ;(useRouter as jest.Mock).mockReturnValue({ push, refresh })
          ;(changerInscriptionsSession as jest.Mock).mockResolvedValue([
            {
              jeune: { id: 'id-beneficiaire-2', nom: 'Puce', prenom: 'Octo' },
              evenements: [
                {
                  id: 'id-rdv',
                  titre: 'Atelier CV',
                  type: 'RENDEZ_VOUS',
                  dateHeureDebut: '2026-07-17T09:00:00.000+02:00',
                  dateHeureFin: '2026-07-17T10:30:00.000+02:00',
                },
              ],
            },
            {
              jeune: { id: 'id-beneficiaire-3', nom: 'Carpe', prenom: 'Maggy' },
              evenements: [
                {
                  id: 'id-session',
                  titre: 'Session Sport',
                  type: 'SESSION_MILO',
                  dateHeureDebut: '2026-07-17T09:00:00.000+02:00',
                  dateHeureFin: '2026-07-17T11:00:00.000+02:00',
                },
              ],
            },
          ])

          const session = unDetailSession({
            session: {
              ...unDetailSession().session,
              dateMaxInscription: DateTime.now().plus({ days: 1 }).toString(),
            },
            inscriptions: [
              {
                idJeune: 'id-beneficiaire-3',
                nom: 'Carpe',
                prenom: 'Maggy',
                statut: 'REFUS_JEUNE',
              },
            ],
          })

          await renderWithContexts(
            <DetailsSessionPage
              session={session}
              beneficiairesStructureMilo={beneficaires}
              returnTo='whatever'
            />
          )

          // When
          await userEvent.click(
            screen.getByRole('button', { name: 'Réinscrire Maggy Carpe' })
          )
          const beneficiaireInput = screen.getByRole('combobox', {
            name: /Recherchez et ajoutez un ou plusieurs bénéficiaires/,
          })
          await userEvent.type(beneficiaireInput, 'Octo Puce')
          await userEvent.type(beneficiaireInput, 'Tom Sawyer')
          await userEvent.click(
            screen.getByRole('button', {
              name: /Enregistrer les modifications/,
            })
          )
        })

        it('reste sur la page et la rafraîchit', () => {
          // Then
          expect(push).not.toHaveBeenCalled()
          expect(refresh).toHaveBeenCalled()
        })

        it('affiche un message par bénéficiaire en conflit', () => {
          // Then
          const alertes = screen.getAllByRole('alert', {
            name: "Inscription impossible : conflit d'horaire",
          })
          expect(alertes).toHaveLength(2)
          expect(alertes[0]).toHaveTextContent(
            'Octo Puce a déjà une inscription à « Atelier CV » le 17/07/2026, de 09:00 à 10:30.'
          )
          expect(alertes[0]).toHaveTextContent(
            'Un jeune ne peut pas être inscrit à 2 événements sur le même créneau.'
          )
          expect(
            within(alertes[0]).getByRole('link', {
              name: 'Voir l’agenda de Octo',
            })
          ).toHaveAttribute(
            'href',
            '/mes-jeunes/id-beneficiaire-2?onglet=agenda'
          )
          expect(alertes[1]).toHaveTextContent(
            'Maggy Carpe a déjà une inscription à « Session Sport » le 17/07/2026, de 09:00 à 11:00.'
          )
        })

        it('retire de la sélection les bénéficiaires en conflit', () => {
          // Then
          const listeInscrits = screen.getByRole('list', {
            name: 'Bénéficiaires inscrits',
          })
          expect(
            within(listeInscrits).queryByText('Octo Puce')
          ).not.toBeInTheDocument()
          expect(
            within(listeInscrits).getByText('Tom Sawyer')
          ).toBeInTheDocument()
          expect(
            within(listeInscrits).getByText('Refus jeune')
          ).toBeInTheDocument()
          expect(screen.getByText('19 places restantes')).toBeInTheDocument()
        })
      })
    })
  })

  describe('si la date limite d’inscription est dépassée', () => {
    beforeEach(async () => {
      // Given
      const session = unDetailSession({
        session: {
          ...unDetailSession().session,
          dateMaxInscription: DateTime.now().minus({ days: 1 }).toString(),
        },
      })

      ;({ container } = await renderWithContexts(
        <DetailsSessionPage
          session={session}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('affiche un message d’alerte', () => {
      //Then
      expect(
        screen.getByText(
          'Les inscriptions ne sont plus possibles car la date limite est atteinte.'
        )
      ).toBeInTheDocument()
    })
  })

  describe('si la date de début est dépassée', () => {
    beforeEach(async () => {
      // Given
      const session = unDetailSession({
        session: {
          ...unDetailSession().session,
          dateHeureDebut: DateTime.now().minus({ days: 1 }).toString(),
        },
      })

      ;({ container } = await renderWithContexts(
        <DetailsSessionPage
          session={session}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      ))
    })

    it('a11y', async () => {
      let results: AxeResults

      await act(async () => {
        results = await axe(container)
      })

      expect(results!).toHaveNoViolations()
    })

    it('affiche un message d’alerte', () => {
      //Then
      expect(
        screen.getByText(
          'Les inscriptions ne sont plus possibles car la date limite est atteinte.'
        )
      ).toBeInTheDocument()
    })

    it('désactive le champs de recherche des bénéficiaires', () => {
      expect(
        screen.getByRole('combobox', {
          name: /Recherchez et ajoutez un ou plusieurs bénéficiaires/,
        })
      ).toBeDisabled()
    })

    it('n’affiche pas le bouton désinscrire', () => {
      expect(() =>
        screen.getByRole('button', { name: /Désinscrire/ })
      ).toThrow()
    })

    it('n’affiche pas les boutons de soumission du formulaire', () => {
      expect(() => screen.getByRole('link', { name: /Annuler/ })).toThrow()
      expect(() =>
        screen.getByRole('button', {
          name: /Enregistrer les modifications/,
        })
      ).toThrow()
    })
  })

  describe('permet de désinscrire un bénéficiaire', () => {
    beforeEach(async () => {
      const session = unDetailSession({
        session: {
          ...unDetailSession().session,
          dateMaxInscription: DateTime.now().plus({ days: 1 }).toString(),
        },
        inscriptions: [
          {
            idJeune: 'id-beneficiaire-2',
            prenom: 'Octo',
            nom: 'Puce',
            statut: 'INSCRIT',
          },
        ],
      })

      await renderWithContexts(
        <DetailsSessionPage
          session={session}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )

      const desinscriptionInput = screen.getByRole('button', {
        name: /Désinscrire Octo Puce/,
      })

      //When
      await userEvent.click(desinscriptionInput)
    })

    it('affiche la modale de désinscription', () => {
      //Then
      expect(
        screen.getByRole('radio', { name: /J’ai fait une erreur/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('radio', { name: /Refus tiers/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('radio', { name: /Refus jeune/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('textbox', { name: /Veuillez préciser le motif/ })
      ).toBeDisabled()
    })

    it('permet d’activer le champs de saisie du motif de désinscription', async () => {
      //When
      const refusJeuneBtn = screen.getByRole('radio', {
        name: /Refus jeune/,
      })

      //When
      await userEvent.click(refusJeuneBtn)

      //Then
      expect(
        screen.getByRole('textbox', { name: /Veuillez préciser le motif/ })
      ).not.toBeDisabled()
    })
  })

  describe('permet de réinscrire un bénéficiaire', () => {
    //Given
    let session: Session

    beforeEach(async () => {
      session = unDetailSession({
        session: {
          ...unDetailSession().session,
          dateMaxInscription: DateTime.now().plus({ days: 1 }).toString(),
        },
        inscriptions: [
          {
            idJeune: 'idHarryBeau',
            nom: 'Beau',
            prenom: 'Harry',
            statut: 'REFUS_TIER',
          },
        ],
      })

      await renderWithContexts(
        <DetailsSessionPage
          session={session}
          beneficiairesStructureMilo={[]}
          returnTo='whatever'
        />
      )
    })

    it('affiche le bouton de réinscription du bénéficiaire désinscrit', async () => {
      //Then
      expect(
        screen.getByRole('button', {
          name: /Réinscrire Harry Beau/,
        })
      ).toBeInTheDocument()
    })

    it('au clic sur le bouton de réinscription, change le statut du bénéficiaire', async () => {
      //Given
      ;(useRouter as jest.Mock).mockReturnValue({
        push: jest.fn(),
        refresh: jest.fn(),
      })
      ;(changerInscriptionsSession as jest.Mock).mockResolvedValue([])

      const reinscriptionBeneficiaireBtn = screen.getByRole('button', {
        name: /Réinscrire Harry Beau/,
      })
      const validationBtn = screen.getByRole('button', {
        name: /Enregistrer/,
      })

      //When
      await userEvent.click(reinscriptionBeneficiaireBtn)
      await userEvent.click(validationBtn)

      //Then
      expect(() =>
        screen.getByRole('button', {
          name: /Réinscrire Harry Beau/,
        })
      ).toThrow()

      expect(
        screen.getByRole('button', {
          name: /Désinscrire Harry Beau/,
        })
      ).toBeInTheDocument()

      expect(changerInscriptionsSession).toHaveBeenCalledWith('session-1', [
        { commentaire: undefined, idJeune: 'idHarryBeau', statut: 'INSCRIT' },
      ])
    })
  })

  describe('Cloture', () => {
    describe('quand la session est à venir', () => {
      it("n'affiche pas le lien Clore", async () => {
        // Given
        const session = unDetailSession({
          session: {
            ...unDetailSession().session,
            statut: StatutEvenement.AVenir,
          },
        })

        await renderWithContexts(
          <DetailsSessionPage
            session={session}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        )

        // Then
        expect(
          screen.queryByRole('link', {
            name: 'Clore',
          })
        ).not.toBeInTheDocument()
      })
    })

    describe('quand la session est à clore', () => {
      beforeEach(async () => {
        // Given
        const session = unDetailSession({
          session: {
            ...unDetailSession().session,
            statut: StatutEvenement.AClore,
          },
        })
        ;({ container } = await renderWithContexts(
          <DetailsSessionPage
            session={session}
            beneficiairesStructureMilo={[]}
            returnTo='whatever'
          />
        ))
      })

      it('a11y', async () => {
        let results: AxeResults

        await act(async () => {
          results = await axe(container)
        })

        expect(results!).toHaveNoViolations()
      })

      it('affiche un message d’alerte', () => {
        //Then
        expect(
          screen.getByText('Cet événement est passé et doit être clos.')
        ).toBeInTheDocument()
      })

      it('affiche un lien pour Clore', () => {
        //Then
        expect(screen.getByRole('link', { name: 'Clore' })).toHaveAttribute(
          'href',
          `/agenda/sessions/session-1/cloture?redirectUrl=whatever`
        )
      })
    })
  })
})

function getToggleVisibiliteSession() {
  return within(getEtapeConfiguration()).getByRole('switch', {
    name: /Rendre visible la session/,
  })
}

function getToggleAutoinscriptionSession() {
  return within(getEtapeConfiguration()).getByRole('switch', {
    name: /Les bénéficiaires peuvent s'inscrire en autonomie/,
  })
}
function getToggleAutodesinscriptionSession() {
  return within(getEtapeConfiguration()).getByRole('switch', {
    name: /Les bénéficiaires peuvent annuler eux-mêmes leur inscription aux ateliers/,
  })
}

function getEtapeConfiguration() {
  return screen.getByRole('group', {
    name: 'Étape 1: Configurez la session',
  })
}
