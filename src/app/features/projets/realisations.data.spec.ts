import { METADONNEES_DU_SITE } from '../../core/seo/site-servi';
import {
  cheminDeLaFiche,
  cleSeoDeLaRealisation,
  familleDeLaRealisation,
  projetDeLaListe,
  REALISATIONS,
  type Realisation,
  realisationDuSlug,
  realisationsDesSlugs,
  realisationsAutourDe,
  tientEnGrand,
  variantesDeLaCapture,
} from './realisations.data';

const realisation: Realisation = {
  slug: 'atelier-test',
  famille: 'apps',
  titre: 'Atelier test',
  description: 'Une description',
  etiquettes: [
    { libelle: 'Artisanat', genre: 'secteur' },
    { libelle: 'Réservation en ligne', genre: 'resultat' },
  ],
  recit: { defi: 'Défi', construit: 'Construit', resultat: 'Résultat' },
  image: '/assets/images/projects/apps/atelier-test/627.webp',
  largeurDeLaCapture: 627,
  hauteurDeLaCapture: 392,
  imageAlt: 'Capture',
};

describe('projetDeLaListe', () => {
  it('mène à sa fiche et nomme ses étiquettes', () => {
    expect(projetDeLaListe(realisation)).toEqual({
      titre: 'Atelier test',
      description: 'Une description',
      etiquettes: ['Artisanat', 'Réservation en ligne'],
      image: '/assets/images/projects/apps/atelier-test/627.webp',
      srcset: [360, 400, 480, 560, 627]
        .map((largeur) => `/assets/images/projects/apps/atelier-test/${largeur}.webp ${largeur}w`)
        .join(', '),
      lien: '/projets/atelier-test',
    });
  });
});

describe('realisationsDesSlugs', () => {
  it('suit l ordre demandé, pas celui de la liste', () => {
    expect(realisationsDesSlugs(['musaium', 'atlanticbike']).map(({ slug }) => slug)).toEqual([
      'musaium',
      'atlanticbike',
    ]);
  });
});

describe('tientEnGrand', () => {
  for (const [largeurDeLaCapture, attendu] of [
    [627, false],
    [1151, false],
    [1152, true],
    [2304, true],
  ] as const) {
    it(`une capture de ${largeurDeLaCapture} px ${attendu ? 'tient' : 'ne tient pas'} dans le grand visuel`, () => {
      expect(tientEnGrand({ ...realisation, largeurDeLaCapture })).toBe(attendu);
    });
  }
});

describe('variantesDeLaCapture', () => {
  const largeurs = (largeurDeLaCapture: number): string[] =>
    variantesDeLaCapture({ slug: 'atelier-test', famille: 'apps', largeurDeLaCapture })
      .split(', ')
      .map((variante) => variante.split(' ')[1]);

  it('une capture de 1200 px ferme ses variantes à 1200 w, sans doublon', () => {
    expect(largeurs(1200)).toEqual([
      '360w',
      '400w',
      '480w',
      '560w',
      '640w',
      '680w',
      '800w',
      '960w',
      '1200w',
    ]);
  });

  it('une capture plus étroite que la plus petite variante ne sert qu elle-même', () => {
    expect(largeurs(300)).toEqual(['300w']);
  });

  it('une capture de 627 px s arrête à sa largeur réelle, après 560 w', () => {
    expect(largeurs(627)).toEqual(['360w', '400w', '480w', '560w', '627w']);
  });

  it('chaque variante pointe le dossier de sa réalisation, rangé par famille', () => {
    expect(
      variantesDeLaCapture({ slug: 'atelier-test', famille: 'outils', largeurDeLaCapture: 300 }),
    ).toBe('/assets/images/projects/outils/atelier-test/300.webp 300w');
  });
});

describe('les repères d une réalisation', () => {
  it('dérivent du slug : chemin et clé de référencement', () => {
    expect([cheminDeLaFiche('musaium'), cleSeoDeLaRealisation('musaium')]).toEqual([
      'projets/musaium',
      'projet-musaium',
    ]);
  });

  it('retrouvent une réalisation par son slug exact, jamais par une autre casse', () => {
    expect(realisationDuSlug('musaium')?.titre).toBe('Musaium');
    expect(realisationDuSlug('Musaium')).toBeUndefined();
    expect(realisationDuSlug(undefined)).toBeUndefined();
  });

  it('VIT2-07 · InnovMind est devenue Musaium : plus de fiche ni de page SEO à l ancien nom', () => {
    expect(realisationDuSlug('innovmind')).toBeUndefined();
    expect(
      METADONNEES_DU_SITE.pages
        .filter(({ id }) => id === 'projet-innovmind' || id === 'projet-musaium')
        .map(({ id, path }) => [id, path]),
    ).toEqual([['projet-musaium', '/projets/musaium']]);
  });

  it('rattachent une réalisation au besoin de contact de sa famille', () => {
    expect(familleDeLaRealisation(realisation).besoin).toBe('app-mobile');
  });
});

describe('realisationsAutourDe', () => {
  it('RYT-4 · mène chaque réalisation à celle qui la suit, et la dernière à la première', () => {
    const slugs = REALISATIONS.map(({ slug }) => slug);

    expect(REALISATIONS.map(({ slug }) => realisationsAutourDe(slug)[2].slug)).toEqual([
      ...slugs.slice(1),
      slugs[0],
    ]);
  });
});
