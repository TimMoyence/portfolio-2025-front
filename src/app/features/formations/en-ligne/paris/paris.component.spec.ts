import { TestBed } from '@angular/core/testing';
import { parisDe, parisMontes } from '../../../../../testing/formations/paris-montes';

const GRAND_PUBLIC = 'prompt-grand-public';
const DEVELOPPEURS = 'prompt-developpeurs';

describe('PAR-3 · le lecteur dit ce qu’il change, et le bilan compte', () => {
  const monter = () => parisMontes(parisDe(GRAND_PUBLIC));
  const nomDu = (numero: number): string =>
    (parisDe(GRAND_PUBLIC).at(numero - 1)?.nom ?? 'absent').replace(/[ \t\n\r\f]+/g, ' ');

  it('aucun pari posé → le total seul', () => {
    expect(monter().bilan()).toBe('0 pari posé sur 6');
    TestBed.resetTestingModule();
    expect(parisMontes(parisDe(DEVELOPPEURS)).bilan()).toBe('0 pari posé sur 5');
  });

  it('un pari confirmé, sans décision ou gardé → 0 démenti, rien à changer', () => {
    const paris = monter();
    paris.poser(1, 'juste');

    expect(paris.bilan()).toBe('1 pari posé sur 6, 0 démenti.');

    paris.decider(1, 'garde');

    expect(paris.bilan()).toBe('1 pari posé sur 6, 0 démenti.');
  });

  it('deux paris dont un démenti, « Je change » sur « Jouer l’expert »', () => {
    const paris = monter();
    paris.poser(1, 'faux');
    paris.poser(2, 'juste');
    paris.decider(1, 'change');

    expect(paris.bilan()).toBe(
      '2 paris posés sur 6, 1 démenti. Vous changez 1 pratique\u00a0: Jouer l’expert',
    );
  });

  it('deux pratiques changées dans le désordre → nommées dans l’ordre de la page', () => {
    const paris = monter();
    paris.poser(3, 'faux');
    paris.decider(3, 'change');
    paris.poser(1, 'faux');
    paris.decider(1, 'change');

    expect(paris.bilan()).toBe(
      `2 paris posés sur 6, 2 démentis. Vous changez 2 pratiques\u00a0: ${nomDu(1)}, ${nomDu(3)}`,
    );
  });

  it('« Je change » puis « Je garde » → la pratique sort du bilan', () => {
    const paris = monter();
    paris.poser(1, 'faux');
    paris.decider(1, 'change');
    paris.decider(1, 'garde');

    expect(paris.bilan()).toBe('1 pari posé sur 6, 1 démenti.');
  });

  it('« Je change » cliqué deux fois → une seule pratique', () => {
    const paris = monter();
    paris.poser(1, 'faux');
    paris.decider(1, 'change');
    paris.decider(1, 'change');

    expect(paris.bilan()).toContain('Vous changez 1 pratique\u00a0: Jouer l’expert');
  });

  it('le choix n’apparaît qu’une fois le pari posé, sans rien présélectionner', () => {
    const paris = monter();
    const etats = (numero: number) =>
      [...paris.carte(numero).querySelectorAll('.pari__decision button')].map((bouton) =>
        bouton.getAttribute('aria-pressed'),
      );

    expect(etats(1)).toEqual([]);

    paris.poser(1, 'juste');

    expect(etats(1)).toEqual(['false', 'false']);
    expect(etats(2)).toEqual([]);

    paris.decider(1, 'change');

    expect(etats(1)).toEqual(['false', 'true']);
  });

  it('le bilan s’annonce et suit le dernier pari', () => {
    const { racine } = monter();

    expect(racine.querySelector('.paris__bilan')?.getAttribute('role')).toBe('status');
    expect(
      racine
        .querySelector('.pari:last-child, .pari')
        ?.compareDocumentPosition(racine.querySelector('.paris__bilan') as Element),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
