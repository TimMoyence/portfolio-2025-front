import { TestBed } from '@angular/core/testing';
import {
  hypothesesDe,
  hypothesesMontees,
} from '../../../../../testing/formations/hypotheses-montees';

const GRAND_PUBLIC = 'prompt-grand-public';
const DEVELOPPEURS = 'prompt-developpeurs';

describe('PAR-3 · le lecteur dit ce qu’il change, et le bilan compte', () => {
  const monter = () => hypothesesMontees(hypothesesDe(GRAND_PUBLIC));
  const nomDu = (numero: number): string =>
    (hypothesesDe(GRAND_PUBLIC).at(numero - 1)?.nom ?? 'absent').replace(/[ \t\n\r\f]+/g, ' ');

  it('aucune hypothèse posée → le total seul', () => {
    expect(monter().bilan()).toBe('0 hypothèse posée sur 6');
    TestBed.resetTestingModule();
    expect(hypothesesMontees(hypothesesDe(DEVELOPPEURS)).bilan()).toBe('0 hypothèse posée sur 5');
  });

  it('une hypothèse confirmée, sans décision ou gardée → 0 démentie, rien à changer', () => {
    const hypotheses = monter();
    hypotheses.poser(1, 'juste');

    expect(hypotheses.bilan()).toBe('1 hypothèse posée sur 6, 0 démentie.');

    hypotheses.decider(1, 'garde');

    expect(hypotheses.bilan()).toBe('1 hypothèse posée sur 6, 0 démentie.');
  });

  it('deux hypothèses dont une démentie, « Je change » sur « Jouer l’expert »', () => {
    const hypotheses = monter();
    hypotheses.poser(1, 'faux');
    hypotheses.poser(2, 'juste');
    hypotheses.decider(1, 'change');

    expect(hypotheses.bilan()).toBe(
      '2 hypothèses posées sur 6, 1 démentie. Vous changez 1 pratique\u00a0: Jouer l’expert',
    );
  });

  it('deux pratiques changées dans le désordre → nommées dans l’ordre de la page', () => {
    const hypotheses = monter();
    hypotheses.poser(3, 'faux');
    hypotheses.decider(3, 'change');
    hypotheses.poser(1, 'faux');
    hypotheses.decider(1, 'change');

    expect(hypotheses.bilan()).toBe(
      `2 hypothèses posées sur 6, 2 démenties. Vous changez 2 pratiques\u00a0: ${nomDu(1)}, ${nomDu(3)}`,
    );
  });

  it('« Je change » puis « Je garde » → la pratique sort du bilan', () => {
    const hypotheses = monter();
    hypotheses.poser(1, 'faux');
    hypotheses.decider(1, 'change');
    hypotheses.decider(1, 'garde');

    expect(hypotheses.bilan()).toBe('1 hypothèse posée sur 6, 1 démentie.');
  });

  it('« Je change » cliqué deux fois → une seule pratique', () => {
    const hypotheses = monter();
    hypotheses.poser(1, 'faux');
    hypotheses.decider(1, 'change');
    hypotheses.decider(1, 'change');

    expect(hypotheses.bilan()).toContain('Vous changez 1 pratique\u00a0: Jouer l’expert');
  });

  it('le choix n’apparaît qu’une fois l’hypothèse posée, sans rien présélectionner', () => {
    const hypotheses = monter();
    const etats = (numero: number) =>
      [...hypotheses.carte(numero).querySelectorAll('.hypothese__decision button')].map((bouton) =>
        bouton.getAttribute('aria-pressed'),
      );

    expect(etats(1)).toEqual([]);

    hypotheses.poser(1, 'juste');

    expect(etats(1)).toEqual(['false', 'false']);
    expect(etats(2)).toEqual([]);

    hypotheses.decider(1, 'change');

    expect(etats(1)).toEqual(['false', 'true']);
  });

  it('le bilan s’annonce et suit la dernière hypothèse', () => {
    const { racine } = monter();

    expect(racine.querySelector('.hypotheses__bilan')?.getAttribute('role')).toBe('status');
    expect(
      racine
        .querySelector('.hypothese:last-child, .hypothese')
        ?.compareDocumentPosition(racine.querySelector('.hypotheses__bilan') as Element),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
