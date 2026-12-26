import {
  hypothesesDe,
  hypothesesMontees,
  type HypothesesMontees,
} from '../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const verdictDe = (montees: HypothesesMontees, numero: number): string =>
  texteDe(montees.refaire(numero)?.querySelector('.refaire__verdict'));

const leconDe = (montees: HypothesesMontees, numero: number): string =>
  texteDe(montees.refaire(numero)?.querySelector('.refaire__lecon'));

const boutonsDe = (montees: HypothesesMontees, numero: number): readonly string[] =>
  textes(montees.refaire(numero) ?? document.createElement('div'), 'button');

const champsEteints = (montees: HypothesesMontees, numero: number): readonly boolean[] =>
  [...(montees.refaire(numero)?.querySelectorAll('input') ?? [])].map((champ) =>
    champ.matches(':disabled'),
  );

const CAS_A_REFAIRE = FORMATIONS_A_HYPOTHESES.flatMap((slug) =>
  hypothesesDe(slug).map(({ pratique, lecon }, rang) => ({
    slug,
    pratique,
    lecon: enLigne(lecon),
    numero: rang + 1,
  })),
);

function premiereRefaite(issue: 'juste' | 'faux'): {
  readonly montees: HypothesesMontees;
  readonly lecon: string;
} {
  const hypotheses = hypothesesDe('prompt-grand-public');
  const montees = hypothesesMontees(hypotheses);
  montees.poser(1, 'faux');
  montees.refaireEn(1, issue);
  return { montees, lecon: enLigne(hypotheses[0].lecon) };
}

describe('REF-1 · se tromper, comprendre, réessayer', () => {
  for (const { slug, pratique, lecon, numero } of CAS_A_REFAIRE) {
    it(`${slug}, ${pratique} : une erreur → la leçon et « Réessayer », sans la bonne réponse ; seconde erreur → la bonne réponse`, () => {
      const montees = hypothesesMontees(hypothesesDe(slug));
      montees.poser(numero, 'juste');
      montees.refaireEn(numero, 'faux');

      expect(verdictDe(montees, numero)).toBe('Pas encore');
      expect(leconDe(montees, numero)).toBe(lecon);
      expect(boutonsDe(montees, numero)).toEqual(['Réessayer']);
      expect(texteDe(montees.refaire(numero))).not.toContain('La bonne réponse');
      expect(montees.refaire(numero)?.querySelector('[data-juste]')).toBeNull();

      montees.reessayer(numero);

      expect(verdictDe(montees, numero)).toBe('');
      expect(champsEteints(montees, numero)).not.toContain(true);
      expect(montees.refaire(numero)?.querySelectorAll('input:checked').length).toBe(0);
      expect(boutonsDe(montees, numero)).toEqual(['Je valide']);

      montees.refaireEn(numero, 'faux');

      expect(verdictDe(montees, numero)).toMatch(/^La bonne réponse\u00a0: .+/);
      expect(leconDe(montees, numero)).toBe(lecon);
      expect(boutonsDe(montees, numero)).toEqual([]);
    });
  }

  it('refaire juste du premier coup → « Bien vu », la leçon, rien à réessayer', () => {
    const { montees, lecon } = premiereRefaite('juste');

    expect(verdictDe(montees, 1)).toBe('Bien vu');
    expect(leconDe(montees, 1)).toBe(lecon);
    expect(boutonsDe(montees, 1)).toEqual([]);
  });

  it('second essai juste → « Bien vu » et la leçon', () => {
    const { montees, lecon } = premiereRefaite('faux');
    montees.reessayer(1);
    montees.refaireEn(1, 'juste');

    expect(verdictDe(montees, 1)).toBe('Bien vu');
    expect(leconDe(montees, 1)).toBe(lecon);
  });

  it('second essai faux → la bonne réponse nomme l’option juste, ou la valeur mesurée', () => {
    const hypotheses = hypothesesDe('prompt-grand-public');
    const [expert] = hypotheses;
    const numeroDuCurseur = hypotheses.findIndex(({ pratique }) => pratique === 'tout-dire') + 1;
    const montees = hypothesesMontees(hypotheses);
    for (const numero of [1, numeroDuCurseur]) {
      montees.poser(numero, 'juste');
      montees.refaireEn(numero, 'faux');
      montees.reessayer(numero);
      montees.refaireEn(numero, 'faux');
    }
    const question = expert.forme === 'curseur' ? undefined : expert.refaire.questions[0];
    const curseur = hypotheses[numeroDuCurseur - 1];
    const mesure = curseur.forme === 'curseur' ? curseur.refaire.curseur.mesure : undefined;

    expect(verdictDe(montees, 1)).toBe(
      `La bonne réponse\u00a0: ${enLigne(question?.options[question.juste].nom ?? 'absente')}`,
    );
    expect(mesure).toBeDefined();
    expect(verdictDe(montees, numeroDuCurseur)).toContain(String(mesure?.max));
  });

  it('page rouverte après un premier essai faux → « Pas encore » et « Réessayer »', () => {
    const { montees: premiere } = premiereRefaite('faux');
    const gardees = premiere.reponses();
    premiere.racine.remove();

    const rouverte = premiere.rouvrir(gardees);

    expect(verdictDe(rouverte, 1)).toBe('Pas encore');
    expect(boutonsDe(rouverte, 1)).toEqual(['Réessayer']);

    rouverte.reessayer(1);
    rouverte.refaireEn(1, 'juste');

    expect(verdictDe(rouverte, 1)).toBe('Bien vu');
  });

  it('hypothèse sans réponse → aucun cas à refaire', () => {
    const montees = hypothesesMontees(hypothesesDe('prompt-grand-public'));

    expect(montees.racine.querySelector('.refaire')).toBeNull();
  });
});
