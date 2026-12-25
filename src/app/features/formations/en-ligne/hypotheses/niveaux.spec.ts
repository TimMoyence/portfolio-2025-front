import {
  formationServie,
  formationsServies,
} from '../../../../../testing/formations/formation-servie';
import { NIVEAUX_DU_PROMPT } from '../../../../../testing/formations/hypotheses-montees';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import {
  cheminDeLaFormation,
  FORMATIONS_EN_LIGNE,
} from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS } from '../../catalogue/formations-list.data';
import { CONTENUS } from '../contenus/contenus';

const formatDeLaCarte = (lien: string): string | undefined =>
  FORMATIONS.find(({ link }) => link === lien)?.meta.find(({ key }) => key === 'Format')?.value;

describe('NIV-1 · aucun lien entre niveaux, hors « Et après »', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → aucun lien vers une autre formation, le retour au catalogue reste`, async () => {
      const liens = [...(await formationServie(slug)).querySelectorAll('a[href^="/formations"]')]
        .filter((lien) => lien.closest('.suivante') === null)
        .map((lien) => lien.getAttribute('href'));

      const pages = liens.map((lien) => lien?.split('#')[0]);

      expect(
        pages.filter((page) => page !== '/formations' && page !== cheminDeLaFormation(slug)),
      ).toEqual([]);
      expect(liens).toContain('/formations');
    });

    it(`carte ${slug} → « Hypothèses + atelier corrigé » si et seulement si la formation a des hypothèses`, () => {
      expect(formatDeLaCarte(cheminDeLaFormation(slug))).toBe(
        CONTENUS[slug].hypotheses === undefined
          ? 'À lire + atelier corrigé'
          : 'Hypothèses + atelier corrigé',
      );
    });
  }
});

describe('PUB-2 · chaque niveau est une page à part', () => {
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

  it('ouvrir un autre niveau → une page neuve, sans hypothèse ni texte repris', async () => {
    const ouvrir = await formationsServies();
    const page = await ouvrir('prompt-grand-public');
    page.querySelector<HTMLInputElement>('.hypothese input[type="radio"]')?.click();
    page.querySelector<HTMLButtonElement>('.hypothese button')?.click();
    const texte = page.querySelector('textarea');
    if (texte !== null) texte.value = 'un brouillon écrit au grand public';

    const decideurs = await ouvrir('prompt-decideurs');

    expect(texteDe(decideurs.querySelector('.hypotheses__bilan'))).toBe('0 hypothèse posée sur 6');
    expect(decideurs.querySelector('textarea')?.value).toBe('');
  });
});
