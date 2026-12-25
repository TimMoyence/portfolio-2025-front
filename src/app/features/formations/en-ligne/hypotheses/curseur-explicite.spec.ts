import { buildCurseur } from '../../../../../testing/factories/formations/hypothese.factory';
import { hypothesesMontees } from '../../../../../testing/formations/hypotheses-montees';
import { texteDe } from '../../../../../testing/texte/textes-dom';

const REFUS = 'Déplacez le curseur avant de valider.';

describe('MOT-3 · le curseur dit ce qu\u0027il attend', () => {
  const monter = () => hypothesesMontees([buildCurseur()]);

  it('curseur intact → aucune valeur choisie, puis un refus qui dit de le déplacer', () => {
    const montees = monter();

    expect(texteDe(montees.carte(1).querySelector('output'))).toBe('');

    montees.valider(1);

    expect(montees.refus(1)).toBe(REFUS);
    expect(montees.resultat(1)).toBe('');
  });

  it('curseur intact au cas refait → le même refus', () => {
    const montees = monter();
    montees.poser(1, 'juste');
    const refaire = montees.refaire(1);

    expect(texteDe(refaire?.querySelector('output'))).toBe('');

    montees.validerLeRefaire(1);

    expect(texteDe(refaire?.querySelector('[role="alert"]'))).toBe(REFUS);
    expect(refaire?.querySelector('.refaire__resultat')).toBeNull();
  });

  it('curseur déplacé puis ramené au départ → la valeur de départ compte', () => {
    const montees = monter();
    montees.valider(1);
    montees.repondre(1, [20]);
    montees.repondre(1, [0]);
    montees.valider(1);

    expect(montees.refus(1)).toBe('');
    expect(montees.resultat(1)).toContain('Votre hypothèse\u00a0: 0\u00a0%');
  });

  it('curseur déplacé avant le script → sa valeur compte', () => {
    const montees = monter();
    const curseur = montees.carte(1).querySelector('input') as HTMLInputElement;
    curseur.value = '40';
    montees.valider(1);

    expect(montees.resultat(1)).toContain('Votre hypothèse\u00a0: 40\u00a0%');
  });
});
