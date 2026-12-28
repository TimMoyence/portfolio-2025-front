import { formationServie } from '../../../../../../testing/formations/formation-servie';
import { texteDe } from '../../../../../../testing/texte/textes-dom';

const MESURES = [
  ['Corriger un bug réel, test rouge avant le code', '0,90', '0,00'],
  ['Contredire un cahier des charges avant de coder', '1,00', '0,00'],
  ['Retrouver un calcul qui existe sous un autre nom', '0,87', '0,60'],
  ['Refuser de faire saisir ce qui se déduit', '1,00', '0,83'],
  ['Répondre à une simple question de lecture', '1,00', '1,00'],
  ['Finir une réponse sans proposer autre chose', '1,00', '1,00'],
  ['Reprendre un travail interrompu', '1,00', '1,00'],
];

describe('FOR-3 · faire prouver son code à une IA', () => {
  it('part du bug de la pause : les deux plages, les 10 heures affichées, les 8 attendues', async () => {
    const page = await formationServie('prouver-son-code-avec-une-ia');
    const cas = texteDe(page.querySelector('.cas'));

    expect(texteDe(page.querySelector('h1'))).toBe('Faire prouver son code à une IA');
    for (const fait of [
      'de 9\u00a0h à 12\u00a0h puis de 14\u00a0h à 19\u00a0h',
      '10 heures',
      '8 heures',
    ]) {
      expect(cas).toContain(fait);
    }
    expect(
      page.querySelector('.cas a[href="https://github.com/TimMoyence/outillage-claude"]'),
    ).not.toBeNull();
  });

  it('montre les sept mesures du 29 novembre 2026, y compris les trois sans écart', async () => {
    const page = await formationServie('prouver-son-code-avec-une-ia');
    const tableau = page.querySelector('table');

    expect(texteDe(tableau?.querySelector('caption'))).toContain('7 cas, 29 novembre 2026');
    expect(
      [...(tableau?.querySelectorAll('tbody tr') ?? [])].map((ligne) =>
        [...ligne.children].map(texteDe),
      ),
    ).toEqual(MESURES);
  });

  it('montre le rejeu à part, avec son nombre d’essais', async () => {
    const page = await formationServie('prouver-son-code-avec-une-ia');

    expect(texteDe(page)).toContain('rejoué seul, le bug de la pause obtient 1,00 sur 2 essais');
    expect(texteDe(page.querySelector('table'))).not.toContain('essais');
  });
});
