import {
  formationServie,
  formationsServies,
} from '../../../../../testing/formations/formation-servie';
import { NIVEAUX_DU_PROMPT } from '../../../../../testing/formations/paris-montes';
import { texteDe } from '../../../../../testing/texte/textes-dom';

const bandeauDe = (page: HTMLElement) =>
  [...page.querySelectorAll('.niveaux li')].map((niveau) => ({
    nom: texteDe(niveau),
    lien: niveau.querySelector('a')?.getAttribute('href') ?? null,
    courant: niveau.querySelector('[aria-current="page"]') !== null,
  }));

describe('PUB-2 · le lecteur choisit son niveau en tête de page', () => {
  it('décideurs → les trois publics, le sien marqué et sans lien', async () => {
    expect(bandeauDe(await formationServie('prompt-decideurs'))).toEqual([
      { nom: 'Grand public', lien: '/formations/prompt-grand-public', courant: false },
      { nom: 'Décideurs', lien: null, courant: true },
      { nom: 'Développeurs', lien: '/formations/prompt-developpeurs', courant: false },
    ]);
  });

  for (const slug of NIVEAUX_DU_PROMPT) {
    it(`${slug} → un seul public marqué`, async () => {
      const niveaux = bandeauDe(await formationServie(slug));

      expect(niveaux.length).toBe(3);
      expect(niveaux.filter(({ courant }) => courant).length).toBe(1);
    });
  }

  it('les trois niveaux → trois titres différents, au même début', async () => {
    const ouvrir = await formationsServies();
    const titres: string[] = [];
    for (const slug of NIVEAUX_DU_PROMPT) {
      titres.push(texteDe((await ouvrir(slug)).querySelector('h1')));
    }

    expect(new Set(titres).size).toBe(3);
    expect(
      titres.filter((titre) => !titre.startsWith('Ce qui marche vraiment dans un prompt')),
    ).toEqual([]);
  });

  it('changer de niveau → une page neuve, sans pari ni texte repris', async () => {
    const ouvrir = await formationsServies();
    const page = await ouvrir('prompt-grand-public');
    page.querySelector<HTMLInputElement>('.pari input[type="radio"]')?.click();
    page.querySelector<HTMLButtonElement>('.pari button')?.click();
    const texte = page.querySelector('textarea');
    if (texte !== null) texte.value = 'un brouillon écrit au grand public';

    const decideurs = await ouvrir('prompt-decideurs');

    expect(texteDe(decideurs.querySelector('.paris__bilan'))).toBe('0 pari posé sur 6');
    expect(decideurs.querySelector('textarea')?.value).toBe('');
  });

  it('une formation sans niveaux → aucun bandeau', async () => {
    const page = await formationServie('automatiser-avec-ia');

    expect(texteDe(page.querySelector('h1'))).not.toBe('');
    expect(page.querySelector('.niveaux')).toBeNull();
  });
});
