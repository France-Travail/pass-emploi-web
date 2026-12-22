import { DateTime } from 'luxon'
import React, { useEffect } from 'react'

import Checkbox from 'components/offres/Checkbox'
import { DistanceRange } from 'components/offres/DistanceRange'
import Input from 'components/ui/Form/Input'
import Label from 'components/ui/Form/Label'
import Select from 'components/ui/Form/Select'
import { Switch } from 'components/ui/Form/Switch'
import { CategorieEngagement, TypeMissionEngagement } from 'interfaces/offre'
import { domainesServiceCivique } from 'referentiel/domaines-service-civique'
import {
  DomaineEngagement,
  domainesBenevolat,
  domainesVolontariat,
} from 'referentiel/engagement'
import { SearchServicesCiviquesQuery } from 'services/services-civiques.service'
import { FormValues } from 'types/form'

type RechercheServicesCiviquesSecondaireProps = {
  onCriteresChange: (nbCriteres: number) => void
  query: FormValues<SearchServicesCiviquesQuery>
  onQueryUpdate: (query: FormValues<SearchServicesCiviquesQuery>) => void
}

const AVEC_QUI: Array<{ typeMission: TypeMissionEngagement; label: string }> = [
  {
    typeMission: TypeMissionEngagement.SAPEURS_POMPIERS,
    label: 'Les pompiers',
  },
  {
    typeMission: TypeMissionEngagement.RESERVE_OPERATIONNELLE,
    label: 'Les armées ou la gendarmerie',
  },
]

export default function RechercheServicesCiviquesSecondaire({
  onCriteresChange,
  query,
  onQueryUpdate,
}: RechercheServicesCiviquesSecondaireProps) {
  const categorie = query.categorie ?? CategorieEngagement.SERVICE_CIVIQUE

  useEffect(() => {
    let nbCriteres = 0
    if (query.domaine) nbCriteres++
    if (query.domaines?.length) nbCriteres++
    if (query.typesVolontariat?.length) nbCriteres++
    if (query.aDistance !== undefined) nbCriteres++
    if (query.ouvertAuxMineurs || query.accessiblePMR) nbCriteres++
    if (query.dateDebut || query.dateFin) nbCriteres++
    if (query.rayon) nbCriteres++
    onCriteresChange(nbCriteres)
  }, [onCriteresChange, query])

  function updateRayon(rayon: number) {
    onQueryUpdate({ ...query, rayon })
  }

  const distance = query.rayon !== undefined && (
    <fieldset className='mt-8 w-full'>
      <legend className='text-base-bold mb-4'>Distance</legend>
      <DistanceRange value={query.rayon} onChange={updateRayon} />
    </fieldset>
  )

  switch (categorie) {
    case CategorieEngagement.BENEVOLAT:
      return (
        <fieldset className='w-1/2 min-w-[300px] flex flex-col gap-8'>
          <legend className='sr-only'>Étape 3: Plus de critères</legend>
          <TypeDeMissions query={query} onQueryUpdate={onQueryUpdate} />
          <Domaines
            referentiel={domainesBenevolat}
            query={query}
            onQueryUpdate={onQueryUpdate}
          />
          <TypeDePublic query={query} onQueryUpdate={onQueryUpdate} />
          <Periode query={query} onQueryUpdate={onQueryUpdate} />
          {distance}
        </fieldset>
      )
    case CategorieEngagement.VOLONTARIAT:
      return (
        <fieldset className='w-1/2 min-w-[300px] flex flex-col gap-8'>
          <legend className='sr-only'>Étape 3: Plus de critères</legend>
          <AvecQui query={query} onQueryUpdate={onQueryUpdate} />
          <Domaines
            referentiel={domainesVolontariat}
            query={query}
            onQueryUpdate={onQueryUpdate}
          />
          {distance}
        </fieldset>
      )
    default:
      return (
        <CriteresServiceCivique
          query={query}
          onQueryUpdate={onQueryUpdate}
          distance={distance}
        />
      )
  }
}

type CritereProps = {
  query: FormValues<SearchServicesCiviquesQuery>
  onQueryUpdate: (query: FormValues<SearchServicesCiviquesQuery>) => void
}

function basculer<T>(valeurs: T[] | undefined, valeur: T): T[] | undefined {
  const resultat = valeurs?.includes(valeur)
    ? valeurs.filter((v) => v !== valeur)
    : [...(valeurs ?? []), valeur]
  return resultat.length ? resultat : undefined
}

// « Près de chez moi » et « Depuis chez moi » : les deux, ou aucun, ne
// filtrent pas
function TypeDeMissions({ query, onQueryUpdate }: CritereProps) {
  const presDeChezMoi = query.aDistance !== true
  const depuisChezMoi = query.aDistance !== false

  function update(pres: boolean, depuis: boolean) {
    const { aDistance, ...autresCriteres } = query
    if (pres === depuis) onQueryUpdate(autresCriteres)
    else onQueryUpdate({ ...autresCriteres, aDistance: depuis })
  }

  return (
    <fieldset className='flex flex-col gap-4'>
      <legend className='text-base-bold mb-4'>Type de missions</legend>
      <Checkbox
        id='type-missions--pres-de-chez-moi'
        value='pres-de-chez-moi'
        label='Près de chez moi'
        checked={presDeChezMoi}
        onChange={() => update(!presDeChezMoi, depuisChezMoi)}
      />
      <Checkbox
        id='type-missions--depuis-chez-moi'
        value='depuis-chez-moi'
        label='Depuis chez moi'
        checked={depuisChezMoi}
        onChange={() => update(presDeChezMoi, !depuisChezMoi)}
      />
    </fieldset>
  )
}

function Domaines({
  referentiel,
  query,
  onQueryUpdate,
}: CritereProps & { referentiel: DomaineEngagement[] }) {
  return (
    <fieldset className='flex flex-col gap-4'>
      <legend className='text-base-bold mb-4'>Domaines</legend>
      {referentiel.map(({ id, libelle }) => (
        <Checkbox
          key={id}
          id={'domaine--' + id}
          value={id}
          label={libelle}
          checked={Boolean(query.domaines?.includes(id))}
          onChange={() =>
            onQueryUpdate({ ...query, domaines: basculer(query.domaines, id) })
          }
        />
      ))}
    </fieldset>
  )
}

function TypeDePublic({ query, onQueryUpdate }: CritereProps) {
  return (
    <fieldset className='flex flex-col gap-4'>
      <legend className='text-base-bold mb-4'>Type de public</legend>
      <Checkbox
        id='public--ouvert-aux-mineurs'
        value='ouvert-aux-mineurs'
        label='Ouvert aux mineurs'
        checked={Boolean(query.ouvertAuxMineurs)}
        onChange={() =>
          onQueryUpdate({
            ...query,
            ouvertAuxMineurs: query.ouvertAuxMineurs ? undefined : true,
          })
        }
      />
      <Checkbox
        id='public--accessible-pmr'
        value='accessible-pmr'
        label='Accessible aux personnes à mobilité réduite'
        checked={Boolean(query.accessiblePMR)}
        onChange={() =>
          onQueryUpdate({
            ...query,
            accessiblePMR: query.accessiblePMR ? undefined : true,
          })
        }
      />
    </fieldset>
  )
}

function Periode({ query, onQueryUpdate }: CritereProps) {
  return (
    <fieldset>
      <legend className='text-base-bold mb-4'>Période</legend>
      <Label htmlFor='date-debut'>À partir de</Label>
      <Input
        type='date'
        id='date-debut'
        value={query.dateDebut ?? ''}
        onChange={(dateDebut: string) =>
          onQueryUpdate({ ...query, dateDebut: dateDebut || undefined })
        }
      />
      <Label htmlFor='date-fin'>Jusqu’au</Label>
      <Input
        type='date'
        id='date-fin'
        value={query.dateFin ?? ''}
        onChange={(dateFin: string) =>
          onQueryUpdate({ ...query, dateFin: dateFin || undefined })
        }
      />
    </fieldset>
  )
}

// Aucun choix : les deux types de volontariat
function AvecQui({ query, onQueryUpdate }: CritereProps) {
  return (
    <fieldset className='flex flex-col gap-4'>
      <legend className='text-base-bold mb-4'>Avec qui</legend>
      {AVEC_QUI.map(({ typeMission, label }) => (
        <Checkbox
          key={typeMission}
          id={'avec-qui--' + typeMission}
          value={typeMission}
          label={label}
          checked={Boolean(query.typesVolontariat?.includes(typeMission))}
          onChange={() =>
            onQueryUpdate({
              ...query,
              typesVolontariat: basculer(query.typesVolontariat, typeMission),
            })
          }
        />
      ))}
    </fieldset>
  )
}

function CriteresServiceCivique({
  query,
  onQueryUpdate,
  distance,
}: CritereProps & { distance: React.ReactNode }) {
  function updateDomaine(domaine: string) {
    onQueryUpdate({ ...query, domaine })
  }

  function toggleDateDebut() {
    if (query.dateDebut) {
      onQueryUpdate({ ...query, dateDebut: undefined })
    } else {
      onQueryUpdate({
        ...query,
        dateDebut: DateTime.now().toISODate(),
      })
    }
  }

  function updateDateDebut(dateDebut: string) {
    onQueryUpdate({ ...query, dateDebut })
  }

  return (
    <fieldset className='w-1/2 min-w-[300px]'>
      <legend className='sr-only'>Étape 3: Plus de critères</legend>
      <Label htmlFor='domaine'>Sélectionner domaine</Label>
      <Select
        id='domaine'
        onChange={updateDomaine}
        defaultValue={query.domaine}
      >
        {domainesServiceCivique.map((domaine) => (
          <option key={domaine.code} value={domaine.code}>
            {domaine.libelle}
          </option>
        ))}
      </Select>

      <fieldset>
        <legend className='text-base-bold mb-6'>Date de début</legend>
        <div className='flex items-center mb-6'>
          <label htmlFor='des-que-possible' className='mr-4'>
            Dès que possible
          </label>
          <Switch
            id='des-que-possible'
            checked={!query.dateDebut}
            onChange={() => toggleDateDebut()}
          />
        </div>
        <div className='flex items-center'>
          <label htmlFor='a-partir-de' className='mr-4'>
            À partir de
          </label>
          <Switch
            id='a-partir-de'
            checked={Boolean(query.dateDebut)}
            onChange={() => {}}
            disabled
          />
        </div>

        {query.dateDebut && (
          <div className='mt-4'>
            <Label htmlFor='date-debut'>Sélectionner une date de début</Label>
            <Input
              type='date'
              id='date-debut'
              value={query.dateDebut}
              onChange={updateDateDebut}
            />
          </div>
        )}
      </fieldset>

      {distance}
    </fieldset>
  )
}
