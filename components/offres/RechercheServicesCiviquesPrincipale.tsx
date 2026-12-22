import React from 'react'

import Checkbox from 'components/offres/Checkbox'
import Etape from 'components/ui/Form/Etape'
import Label from 'components/ui/Form/Label'
import Select from 'components/ui/Form/Select'
import SelectAutocompleteWithFetch from 'components/ui/Form/SelectAutocompleteWithFetch'
import { CategorieEngagement } from 'interfaces/offre'
import { Commune } from 'interfaces/referentiel'
import { activitesEngagement } from 'referentiel/engagement'
import { SearchServicesCiviquesQuery } from 'services/services-civiques.service'
import { FormValues } from 'types/form'

type RechercheServicesCiviquesPrincipaleProps = {
  recupererCommunes: (search: string) => Promise<Commune[]>
  query: FormValues<SearchServicesCiviquesQuery>
  onQueryUpdate: (query: FormValues<SearchServicesCiviquesQuery>) => void
}
const RAYON_DEFAULT = 10
const TOUTES_LES_ACTIVITES = 'toutes'

export default function RechercheServicesCiviquesPrincipale({
  recupererCommunes,
  query,
  onQueryUpdate,
}: RechercheServicesCiviquesPrincipaleProps) {
  const categorie = query.categorie ?? CategorieEngagement.SERVICE_CIVIQUE
  const estServiceCivique = categorie === CategorieEngagement.SERVICE_CIVIQUE
  const estBenevolat = categorie === CategorieEngagement.BENEVOLAT

  function updateCommune({
    selected,
    hasError,
  }: {
    selected?: Commune
    hasError: boolean
  }) {
    const { commune, rayon, ...autresCriteres } = query
    if (selected) {
      onQueryUpdate({
        ...autresCriteres,
        hasError,
        commune: selected,
        rayon: rayon ?? RAYON_DEFAULT,
      })
    } else {
      onQueryUpdate({ ...autresCriteres, hasError })
    }
  }

  function updateActivite(activite: string) {
    onQueryUpdate({
      ...query,
      activite: activite === TOUTES_LES_ACTIVITES ? undefined : activite,
    })
  }

  // Comme dans l'app : une mission à distance n'a pas de lieu
  function toggleADistance() {
    const { commune, rayon, aDistance, ...autresCriteres } = query
    if (aDistance) onQueryUpdate({ ...autresCriteres, hasError: false })
    else onQueryUpdate({ ...autresCriteres, hasError: false, aDistance: true })
  }

  return (
    <Etape numero={2} titre='Critères de recherche'>
      {!estServiceCivique && (
        <>
          <Label htmlFor='activite'>Activité</Label>
          <Select
            id='activite'
            required={true}
            onChange={updateActivite}
            defaultValue={query.activite ?? TOUTES_LES_ACTIVITES}
          >
            <option value={TOUTES_LES_ACTIVITES}>Toutes</option>
            {activitesEngagement.map((activite) => (
              <option key={activite} value={activite}>
                {activite}
              </option>
            ))}
          </Select>
        </>
      )}

      <Label htmlFor='communes'>
        {{
          main: estServiceCivique ? 'Localisation' : 'Lieu de la mission',
          helpText: 'Saisissez une ville',
        }}
      </Label>
      <SelectAutocompleteWithFetch<Commune>
        key={query.aDistance ? 'communes--a-distance' : 'communes'}
        id='communes'
        fetch={recupererCommunes}
        fieldNames={{ id: 'code', value: 'libelle' }}
        onUpdateSelected={updateCommune}
        errorMessage='Veuillez saisir une commune correcte.'
        defaultValue={query.commune?.libelle}
        disabled={Boolean(query.aDistance)}
      />

      {estBenevolat && (
        <Checkbox
          id='missions-a-distance'
          value='missions-a-distance'
          label='Missions à distance'
          checked={Boolean(query.aDistance)}
          onChange={toggleADistance}
        />
      )}
    </Etape>
  )
}
