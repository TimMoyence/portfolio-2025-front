import ateliers from '../../../../../../../contrat/ateliers-servis.gen.json';
import {
  NIVEAUX_DU_PROMPT,
  hypothesesDe,
  hypothesesMontees,
} from '../../../../../../testing/formations/hypotheses-montees';
import type { SlugDeFormation } from '../../../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../contenus';

const resultatPose = (slug: SlugDeFormation, pratique: string): string => {
  const posees = hypothesesDe(slug);
  const numero = posees.findIndex((hypothese) => hypothese.pratique === pratique) + 1;
  const hypotheses = hypothesesMontees(posees);
  hypotheses.poser(numero, 'juste');
  return hypotheses.resultat(numero);
};

describe('PAR-6 · l’effet affiché ne contredit jamais la mesure', () => {
  it('plusieurs approches : autant de réussites, plus du double de jetons → « Ça nuit »', () => {
    const resultat = resultatPose('prompt-developpeurs', 'approches');

    expect(resultat).toContain('à peu près aussi nombreuses');
    expect(resultat).toContain('plus de deux fois plus nombreux');
    expect(resultat).toContain('Ça nuit');
    expect(resultat).not.toContain('Ça ne change rien');
  });

  it('AGENTS.md écrit par l’agent : aucune différence sur les tâches → « Ça ne change rien »', () => {
    const resultat = resultatPose('prompt-developpeurs', 'contexte');

    expect(resultat).toContain('La mesure\u00a0: Aucune différence fiable');
    expect(resultat).toContain('Ça ne change rien');
  });

  it('deux mesures dont une bouge → jamais « Ça ne change rien »', () => {
    const doubles = NIVEAUX_DU_PROMPT.flatMap(hypothesesDe).filter(
      ({ forme }) => forme === 'cadrans',
    );

    expect(doubles.length).toBe(3);
    expect(doubles.filter(({ effet }) => effet === 'sans-effet')).toEqual([]);
  });

  for (const slug of ['prompt-grand-public', 'prompt-decideurs'] as const) {
    it(`${slug} → « étape par étape » allonge le temps de réponse, pas la réponse`, () => {
      const mesures = hypothesesDe(slug)
        .flatMap(({ preuves }) => preuves)
        .filter(({ etude }) => etude.lien.endsWith('2506.07142'))
        .map(({ mesure }) => mesure);

      expect(mesures.length).toBe(1);
      expect(mesures[0]).toContain('allonge le temps de réponse de 20 à 80');
    });
  }
});

describe('MET-1 · la méthode des décideurs et le corrigé demandent la même chose', () => {
  it('un tableau par offre et une recommandation, des deux côtés', () => {
    const methode = CONTENUS['prompt-decideurs'].methode.aCopier;
    const corrige = ateliers['prompt-decideurs'].fr.corrige;

    expect(corrige).toContain('une ligne par devis');
    expect(corrige).toContain('Termine par ta recommandation');
    expect(methode).toContain('une ligne par offre');
    expect(methode).toContain('Termine par ta recommandation');
    expect(methode).not.toContain('Ne choisis pas à ma place');
  });
});
