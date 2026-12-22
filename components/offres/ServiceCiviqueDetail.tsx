import LienPartageOffre from 'components/offres/LienPartageOffre'
import PageActionsPortal from 'components/PageActionsPortal'
import { ButtonStyle } from 'components/ui/Button/Button'
import IconComponent, { IconName } from 'components/ui/IconComponent'
import { DataTag } from 'components/ui/Indicateurs/DataTag'
import ExternalLink from 'components/ui/Navigation/ExternalLink'
import {
  DetailServiceCivique,
  IndemnisationServiceCivique,
  LIBELLES_TYPE_MISSION,
  TypeMissionEngagement,
} from 'interfaces/offre'
import {
  libelleDomaineEngagement,
  libellePublicAide,
} from 'referentiel/engagement'
import { toShortDate } from 'utils/date'

type ServiceCiviqueDetailProps = {
  offre: DetailServiceCivique
  onLienExterne: (label: string) => void
}
export default function ServiceCiviqueDetail({
  offre,
  onLienExterne,
}: ServiceCiviqueDetailProps) {
  const dateDeDebutFormate: string | undefined =
    offre.dateDeDebut && toShortDate(offre.dateDeDebut)
  const dateDeFinFormate: string | undefined =
    offre.dateDeFin && toShortDate(offre.dateDeFin)

  const estServiceCivique =
    !offre.typeMission ||
    offre.typeMission === TypeMissionEngagement.SERVICE_CIVIQUE
  const estBenevolat = offre.typeMission === TypeMissionEngagement.BENEVOLAT

  const hasInfo = Boolean(
    offre.organisation ||
    offre.codeDepartement ||
    offre.ville ||
    offre.dateDeDebut ||
    offre.dateDeFin ||
    offre.aDistance ||
    offre.rythme ||
    offre.nombrePlaces ||
    offre.indemnisation
  )
  const hasConditions = Boolean(
    offre.prerequis?.length ||
    offre.publicsAides?.length ||
    offre.ouvertAuxMineurs !== undefined ||
    offre.accessiblePMR
  )
  const hasAdresse = Boolean(
    offre.adresseMission || offre.codePostal || offre.ville
  )
  const hasDescription = Boolean(
    hasAdresse || offre.description || offre.lienAnnonce
  )
  const hasOrganisation = Boolean(
    offre.organisation ||
    offre.urlOrganisation ||
    offre.adresseOrganisation ||
    offre.descriptionOrganisation
  )

  const sectionTitleStyle =
    'inline-flex items-center w-full text-m-bold text-grey-800 pb-6 border-b border-solid border-primary-lighten'
  const pStyle = 'mt-4 text-s-regular pb-4 '

  return (
    <>
      <PageActionsPortal>
        <LienPartageOffre
          titreOffre={offre.titre}
          href={`/offres/service-civique/${offre.id}/partage`}
          style={ButtonStyle.PRIMARY}
        />
      </PageActionsPortal>

      <div className='max-w-2xl mx-auto'>
        {offre.typeMission &&
          offre.typeMission !== TypeMissionEngagement.SERVICE_CIVIQUE && (
            <p className='mb-2 text-s-bold text-primary'>
              <span className='sr-only'>Type de mission : </span>
              {LIBELLES_TYPE_MISSION[offre.typeMission]}
            </p>
          )}
        <p className='mb-2'>
          <span className='sr-only'>Domaine : </span>
          <span className='capitalize'>
            {estServiceCivique
              ? offre.domaine
              : libelleDomaineEngagement(offre.domaine)}
          </span>
        </p>

        <h2 className='text-l-bold text-primary'>{offre.titre}</h2>

        {hasInfo && (
          <section aria-labelledby='heading-info' className='mt-6'>
            <h3 id='heading-info' className='sr-only'>
              Informations du service civique
            </h3>

            <dl>
              {offre.organisation && (
                <>
                  <dt className='sr-only'>Organisation</dt>
                  <dd>{offre.organisation}</dd>
                </>
              )}

              {offre.aDistance && (
                <>
                  <dt className='sr-only'>Lieu</dt>
                  <dd className='mt-6'>
                    <DataTag
                      text='Mission à distance'
                      iconName={IconName.LocationOn}
                    />
                  </dd>
                </>
              )}

              {!offre.aDistance && (offre.codeDepartement || offre.ville) && (
                <>
                  <dt className='sr-only'>Localisation</dt>
                  <dd className='mt-6'>
                    <DataTag
                      text={`${offre.codeDepartement} - ${offre.ville}`}
                      iconName={IconName.LocationOn}
                    />
                  </dd>
                </>
              )}

              {offre.dateDeDebut && (
                <>
                  <dt className='sr-only'>Date de début</dt>
                  <dd className='mt-2'>
                    <DataTag
                      text={'Commence le ' + dateDeDebutFormate}
                      iconName={IconName.EventFill}
                    />
                  </dd>
                </>
              )}

              {offre.dateDeFin && (
                <>
                  <dt className='sr-only'>Date de fin</dt>
                  <dd className='mt-2'>
                    <DataTag
                      text={'Termine le ' + dateDeFinFormate}
                      iconName={IconName.EventFill}
                    />
                  </dd>
                </>
              )}

              {offre.rythme && (
                <>
                  <dt className='sr-only'>Rythme</dt>
                  <dd className='mt-2'>
                    <DataTag text={offre.rythme} iconName={IconName.Schedule} />
                  </dd>
                </>
              )}

              {offre.nombrePlaces && (
                <>
                  <dt className='sr-only'>Nombre de places</dt>
                  <dd className='mt-2'>
                    <DataTag
                      text={libelleNombrePlaces(
                        offre.nombrePlaces,
                        estBenevolat
                      )}
                      iconName={IconName.PeopleFill}
                    />
                  </dd>
                </>
              )}

              {offre.indemnisation && (
                <>
                  <dt className='sr-only'>Indemnisation</dt>
                  <dd className='mt-2'>
                    <DataTag
                      text={libelleIndemnisation(offre.indemnisation)}
                      iconName={IconName.Euro}
                    />
                  </dd>
                </>
              )}
            </dl>
          </section>
        )}

        {hasDescription && (
          <section aria-labelledby='heading-mission' className='mt-6'>
            <h3 id='heading-mission' className={sectionTitleStyle}>
              <SectionTitleDot />
              Mission
            </h3>

            <dl>
              {hasAdresse && (
                <>
                  <dt className='sr-only'>Adresse</dt>
                  <dd className={pStyle}>
                    {offre.adresseMission}, {offre.codePostal} {offre.ville}
                  </dd>
                </>
              )}

              {offre.description && (
                <>
                  <dt className='sr-only'>Description</dt>
                  <dd className={`${pStyle} whitespace-pre-wrap`}>
                    {offre.description}
                  </dd>
                </>
              )}

              {offre.lienAnnonce && (
                <>
                  <dt className='sr-only'>Lien offre</dt>
                  <dd
                    className={`${pStyle} text-primary hover:text-primary-darken`}
                  >
                    <ExternalLink
                      href={offre.lienAnnonce}
                      label={libelleLienAnnonce(offre.typeMission)}
                      onClick={() => onLienExterne('Lien Offre externe')}
                    />
                  </dd>
                </>
              )}
            </dl>
          </section>
        )}

        {hasConditions && (
          <section aria-labelledby='heading-conditions' className='mt-10'>
            <h3 id='heading-conditions' className={sectionTitleStyle}>
              <SectionTitleDot />
              Pour qui
            </h3>

            <dl>
              {Boolean(offre.prerequis?.length) && (
                <>
                  <dt className={`${pStyle} text-base-bold pb-0`}>
                    Pré-requis
                  </dt>
                  <dd>
                    <ul className='list-disc ml-6 text-s-regular'>
                      {offre.prerequis!.map((prerequis) => (
                        <li key={prerequis}>{prerequis}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}

              {Boolean(offre.publicsAides?.length) && (
                <>
                  <dt className={`${pStyle} text-base-bold pb-0`}>
                    Public aidé
                  </dt>
                  <dd>
                    <ul className='list-disc ml-6 text-s-regular'>
                      {offre.publicsAides!.map((code) => (
                        <li key={code}>{libellePublicAide(code)}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}

              {offre.ouvertAuxMineurs !== undefined && (
                <>
                  <dt className='sr-only'>Âge</dt>
                  <dd className={pStyle}>
                    {offre.ouvertAuxMineurs
                      ? 'Mission ouverte aux mineurs'
                      : 'Mission ouverte aux majeurs uniquement'}
                  </dd>
                </>
              )}

              {offre.accessiblePMR && (
                <>
                  <dt className='sr-only'>Accessibilité</dt>
                  <dd className={pStyle}>
                    Accessible aux personnes à mobilité réduite
                  </dd>
                </>
              )}
            </dl>
          </section>
        )}

        {hasOrganisation && (
          <section aria-labelledby='heading-organisation' className='mt-10'>
            <h3 id='heading-organisation' className={sectionTitleStyle}>
              <SectionTitleDot />
              Organisation
            </h3>

            <dl>
              {offre.organisation && (
                <>
                  <dt className='sr-only'>Nom</dt>
                  <dd className={pStyle}>{offre.organisation}</dd>
                </>
              )}

              {offre.urlOrganisation && (
                <>
                  <dt className='sr-only'>Lien organisation</dt>
                  <dd
                    className={`${pStyle} text-primary hover:text-primary-darken`}
                  >
                    <ExternalLink
                      href={offre.urlOrganisation}
                      label='Site de l’entreprise'
                      onClick={() => onLienExterne('Lien Site entreprise')}
                    />
                  </dd>
                </>
              )}

              {offre.adresseOrganisation && (
                <>
                  <dt className='sr-only'>Adresse</dt>
                  <dd className={pStyle}>{offre.adresseOrganisation}</dd>
                </>
              )}

              {offre.descriptionOrganisation && (
                <>
                  <dt className='sr-only'>Description</dt>
                  <dd className={`${pStyle} whitespace-pre-wrap`}>
                    {offre.descriptionOrganisation}
                  </dd>
                </>
              )}
            </dl>
          </section>
        )}
      </div>
    </>
  )
}

function libelleLienAnnonce(typeMission?: TypeMissionEngagement): string {
  switch (typeMission) {
    case TypeMissionEngagement.BENEVOLAT:
      return 'Je propose mon aide'
    case TypeMissionEngagement.SAPEURS_POMPIERS:
    case TypeMissionEngagement.RESERVE_OPERATIONNELLE:
      return 'Je découvre la mission'
    default:
      return 'Voir l’offre détaillée'
  }
}

function libelleNombrePlaces(nombre: number, estBenevolat: boolean): string {
  if (estBenevolat)
    return `${nombre} bénévole${nombre > 1 ? 's' : ''} recherché${nombre > 1 ? 's' : ''}`
  return `${nombre} place${nombre > 1 ? 's' : ''}`
}

const UNITES_INDEMNISATION: Record<string, string> = {
  hour: 'par heure',
  day: 'par jour',
  month: 'par mois',
  year: 'par an',
}
const TYPES_INDEMNISATION: Record<string, string> = {
  gross: 'brut',
  net: 'net',
}

function libelleIndemnisation({
  montant,
  montantMax,
  unite,
  type,
}: IndemnisationServiceCivique): string {
  const montants =
    montantMax && montantMax !== montant
      ? `Entre ${montant} et ${montantMax} €`
      : `${montant} €`
  return [
    montants,
    type && TYPES_INDEMNISATION[type],
    unite && UNITES_INDEMNISATION[unite],
  ]
    .filter(Boolean)
    .join(' ')
}

function SectionTitleDot() {
  return (
    <IconComponent
      name={IconName.DecorativePoint}
      focusable={false}
      aria-hidden={true}
      className='inline w-2 h-2 fill-primary mr-4'
    />
  )
}
