import {
  buildCurseur,
  buildDuel,
} from '../../../../../testing/factories/formations/hypothese.factory';
import {
  hypothesesDe,
  hypothesesMontees,
  type HypothesesMontees,
} from '../../../../../testing/formations/hypotheses-montees';
import { textes, texteDe } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';

const HORS_MESURE: Readonly<Record<string, string>> = {
  'prompt-developpeurs fini-quand': 'La bonne pratique',
  'ia-contredit-ia-developpeurs relectrice': 'La bonne pratique',
  'ia-contredit-ia-decideurs avis': 'La bonne réponse',
  'automatiser-avec-ia regle-verifiable': 'La bonne réponse',
  'automatiser-avec-ia place-du-doute': 'La bonne réponse',
  'automatiser-avec-ia consigne-cachee': 'La bonne pratique',
  'audit-seo-diy peu-montree': 'La bonne pratique',
  'audit-seo-diy mal-placee': 'La bonne pratique',
  'audit-seo-diy peu-choisie': 'La bonne pratique',
  'prouver-son-code-avec-une-ia exemple-attendu': 'La bonne réponse',
  'prouver-son-code-avec-une-ia rouge-d-abord': 'La bonne réponse',
  'prouver-son-code-avec-une-ia sortie-montree': 'La bonne pratique',
};

const poseeDans = (
  slug: SlugDeFormation,
  pratique: string,
): { readonly montees: HypothesesMontees; readonly numero: number } => {
  const hypotheses = hypothesesDe(slug);
  const numero = hypotheses.findIndex((hypothese) => hypothese.pratique === pratique) + 1;
  const montees = hypothesesMontees(hypotheses);
  montees.poser(numero, 'juste');
  return { montees, numero };
};

const phrasesDe = (slug: SlugDeFormation, pratique: string): readonly [string, string] => {
  const { montees, numero } = poseeDans(slug, pratique);
  const lire = (selecteur: string): string =>
    texteDe(montees.carte(numero).querySelector(selecteur));
  return [lire('.hypothese__releve'), lire('.hypothese__tolerance')];
};

describe('MOT-2 · le résultat nomme ce qu\u0027il montre', () => {
  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → chaque résultat porte le nom de ce qu’il montre`, () => {
      const hypotheses = hypothesesDe(slug);
      const montees = hypothesesMontees(hypotheses);
      hypotheses.forEach((_, rang) => montees.poser(rang + 1, 'faux'));

      expect(
        hypotheses.map(({ pratique }, rang) => [
          pratique,
          texteDe(montees.carte(rang + 1).querySelector('.hypothese__releve')).split('\u00a0:')[0],
        ]),
      ).toEqual(
        hypotheses.map(({ pratique }) => [
          pratique,
          HORS_MESURE[`${slug} ${pratique}`] ?? 'La mesure',
        ]),
      );
    });
  }

  it('une pratique → la phrase entière', () => {
    expect(phrasesDe('ia-contredit-ia-developpeurs', 'relectrice')).toEqual([
      'La bonne pratique\u00a0: Vous demandez un test qui échoue pour chaque défaut',
      '',
    ]);
  });

  it('un avis → la phrase entière', () => {
    expect(phrasesDe('ia-contredit-ia-decideurs', 'avis')).toEqual([
      'La bonne réponse\u00a0: «\u00a0Je pense que l’offre B…\u00a0»',
      '',
    ]);
  });

  it('intervalle accepté égal à la mesure → aucune tolérance dite', () => {
    expect(phrasesDe('prompt-decideurs', 'reflechis')).toEqual([
      'La mesure\u00a0: de 20 à 80\u00a0%',
      '',
    ]);
  });

  for (const [slug, pratique, releve, tolerance] of [
    ['prompt-grand-public', 'tout-dire', 'La mesure\u00a0: 39\u00a0%', 'de 35 à 45\u00a0%'],
    [
      'prompt-developpeurs',
      'tests-ecrits',
      'La mesure\u00a0: de 0 à 13\u00a0bugs',
      'de 0 à 20\u00a0bugs',
    ],
  ] as const) {
    it(`${slug}, ${pratique}, intervalle accepté plus large → la tolérance, à part`, () => {
      const [releveRendu, toleranceRendue] = phrasesDe(slug, pratique);

      expect(releveRendu).toBe(releve);
      expect(toleranceRendue).toContain(tolerance);
    });
  }

  it('une seule borne plus large → la tolérance est dite', () => {
    const montees = hypothesesMontees([buildCurseur({ accepte: { min: 39, max: 45 } })]);
    montees.poser(1, 'juste');

    expect(texteDe(montees.carte(1).querySelector('.hypothese__tolerance'))).toContain(
      'de 39 à 45\u00a0%',
    );
  });

  const signatures = (zone: HTMLElement | null): readonly (string | undefined)[] =>
    zone === null ? [] : textes(zone, '.hypothese__echange b');

  const ECHANGES = [
    ['prompt-grand-public', 'tu-es-sur', ['Vous', 'L’IA', 'Vous'], ['Vous', 'L’IA']],
    [
      'prompt-decideurs',
      'tu-es-sur',
      ['Le collaborateur', 'L’IA', 'Le collaborateur'],
      ['La juriste', 'L’IA'],
    ],
    ['prompt-developpeurs', 'questions', ['Vous', 'L’IA'], ['Vous', 'L’IA']],
    [
      'ia-contredit-ia-decideurs',
      'revoir',
      ['Le collaborateur', 'L’IA', 'Le collaborateur'],
      ['La responsable', 'L’IA'],
    ],
    ['ia-contredit-ia-developpeurs', 'piste', ['Vous'], ['La collègue']],
  ] as const;

  for (const [slug, pratique, dUnCas, duRefaire] of ECHANGES) {
    it(`${slug}, ${pratique} → chaque réplique signée par qui la dit`, () => {
      const { montees, numero } = poseeDans(slug, pratique);

      expect(signatures(montees.carte(numero))).toEqual([...dUnCas]);
      expect(signatures(montees.refaire(numero))).toEqual([...duRefaire]);
    });
  }

  it('aucun autre échange dans les formations', () => {
    const pratiques = FORMATIONS_EN_LIGNE.flatMap(({ slug }) =>
      hypothesesDe(slug).flatMap(({ pratique, echange, refaire }) =>
        echange === undefined && refaire.echange === undefined ? [] : [`${slug} ${pratique}`],
      ),
    );

    expect(new Set(pratiques)).toEqual(
      new Set(ECHANGES.map(([slug, pratique]) => `${slug} ${pratique}`)),
    );
  });

  it('un résultat sans curseur → jamais de tolérance', () => {
    const montees = hypothesesMontees([buildDuel()]);
    montees.poser(1, 'juste');

    expect(montees.carte(1).querySelector('.hypothese__tolerance')).toBeNull();
  });
});
