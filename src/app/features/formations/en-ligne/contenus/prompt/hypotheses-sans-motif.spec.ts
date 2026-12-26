import {
  NIVEAUX_DU_PROMPT,
  hypothesesDe,
} from '../../../../../../testing/formations/hypotheses-montees';
import { devoileUnResultat } from '../../../../../../testing/formations/resultats-devoiles';
import { FORMATIONS } from '../../../catalogue/formations-list.data';
import type { Hypothese } from '../../hypotheses/hypothese.model';
import { CONTENUS } from '../contenus';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';

const GRAND_PUBLIC = 'prompt-grand-public';
const DECIDEURS = 'prompt-decideurs';
const DEVELOPPEURS = 'prompt-developpeurs';

const SEPT_FORMES: readonly Hypothese['forme'][] = [
  'cadrans',
  'cas',
  'curseur',
  'devine',
  'duel',
  'inspection',
  'replique',
];

const AGENTS_DE_CODE = /agents? de code|AGENTS\.md|dépôt|coding agents?|repositor(?:y|ies)/i;

const plusLongueSuite = (valeurs: readonly unknown[]): number => {
  let longueur = 0;
  let record = 0;
  valeurs.forEach((valeur, rang) => {
    longueur = valeur === valeurs[rang - 1] ? longueur + 1 : 1;
    record = Math.max(record, longueur);
  });
  return record;
};

const rangsJustes = (hypotheses: readonly Hypothese[]): readonly number[] =>
  hypotheses.flatMap((hypothese) =>
    hypothese.forme === 'curseur' || hypothese.questions.length > 1
      ? []
      : [hypothese.questions[0].juste],
  );

describe('PAR-4 · aucun motif ne se devine d’une hypothèse à l’autre', () => {
  it('la mesure d’une suite compte les valeurs voisines identiques', () => {
    expect(plusLongueSuite([1, 1, 2])).toBe(2);
    expect(plusLongueSuite([1, 1, 1])).toBe(3);
    expect(plusLongueSuite([])).toBe(0);
  });

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → formes mêlées, jamais deux voisines identiques`, () => {
      const formes = hypothesesDe(slug).map(({ forme }) => forme);

      expect(new Set(formes).size).toBeGreaterThanOrEqual(4);
      expect(plusLongueSuite(formes)).toBe(1);
    });

    it(`${slug} → au moins trois effets, jamais plus de deux identiques de suite`, () => {
      const effets = hypothesesDe(slug).map(({ effet }) => effet);

      expect(new Set(effets).size).toBeGreaterThanOrEqual(3);
      expect(plusLongueSuite(effets)).toBeLessThanOrEqual(2);
    });

    it(`${slug} → la bonne réponse change de place`, () => {
      const rangs = rangsJustes(hypothesesDe(slug));

      expect(rangs.length).toBeGreaterThanOrEqual(3);
      expect(plusLongueSuite(rangs)).toBeLessThanOrEqual(2);
      expect(new Set(rangs).size).toBeGreaterThanOrEqual(2);
    });

    it(`${slug} → rien de ce qui se lit hors des hypothèses ne donne une réponse`, () => {
      const { titre, accroche, promesses, methode, limites } = CONTENUS[slug];
      const carte = FORMATIONS.find(({ link }) => link === `/formations/${slug}`);
      const textes = [
        titre,
        accroche,
        ...promesses,
        methode.mode,
        methode.aCopier,
        ...limites,
        carte?.title ?? '',
        carte?.description ?? '',
      ];

      expect(textes.filter((texte) => texte === '')).toEqual([]);
      expect(textes.filter(devoileUnResultat)).toEqual([]);
      expect(devoileUnResultat('la réussite baisse de 39 %')).toBe(true);
    });
  }

  it('grand public et décideurs → les six mêmes pratiques, dans deux ordres', () => {
    const [unes, autres] = ([GRAND_PUBLIC, DECIDEURS] as const).map((slug) =>
      hypothesesDe(slug).map(({ pratique }) => pratique),
    );

    expect(unes.length).toBe(6);
    expect(new Set(unes).size).toBe(6);
    expect(new Set(autres)).toEqual(new Set(unes));
    expect(autres.length).toBe(6);
    expect(autres).not.toEqual(unes);
  });

  it('développeurs → cinq hypothèses, toutes sur les agents de code', () => {
    const hypotheses = hypothesesDe(DEVELOPPEURS);

    expect(hypotheses.length).toBe(5);
    expect(hypotheses.filter((hypothese) => !/agent/i.test(JSON.stringify(hypothese)))).toEqual([]);
  });

  for (const slug of [GRAND_PUBLIC, DECIDEURS] as const) {
    it(`${slug} → jamais un mot sur les agents de code`, () => {
      const hypotheses = JSON.stringify(hypothesesDe(slug));

      expect(hypotheses.length).toBeGreaterThan(1000);
      expect(hypotheses).not.toMatch(AGENTS_DE_CODE);
    });
  }

  it('les sept formes servent toutes', () => {
    const formes = new Set(NIVEAUX_DU_PROMPT.flatMap(hypothesesDe).map(({ forme }) => forme));

    expect(formes).toEqual(new Set(SEPT_FORMES));
  });
});
