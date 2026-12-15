import { cheminInterne } from 'utils/cheminInterne'

describe('cheminInterne', () => {
  it.each(['/agenda', '/mes-jeunes?source=email', '/'])(
    'garde le chemin du site %s',
    (url) => {
      expect(cheminInterne(url)).toEqual(url)
    }
  )

  it.each([
    ['une adresse d’un autre site', 'https://site-externe.fr'],
    ['une adresse sans protocole', '//site-externe.fr'],
    ['une adresse avec antislash', '/\\site-externe.fr'],
    ['une adresse avec tabulation', '/\t/site-externe.fr'],
    ['une adresse avec retour à la ligne', '/\n/site-externe.fr'],
    ['une adresse avec retour chariot et antislash', '/\r\\site-externe.fr'],
    ['un chemin relatif', 'agenda'],
    ['un schéma javascript', 'javascript:alert(1)'],
    ['une valeur vide', ''],
    ['une valeur absente', undefined],
    ['une valeur nulle', null],
  ])('refuse %s', (_description, url) => {
    expect(cheminInterne(url)).toBeUndefined()
  })
})
