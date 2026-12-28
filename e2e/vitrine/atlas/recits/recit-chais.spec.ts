import { expect, test } from '@playwright/test';
import { leResultatEst, ouvrirLaDemo, saisir } from './demonstration';

const DEUX_LOTS = "Prenez de l'eau-de-vie dans les deux lots pour composer un assemblage.";
const ENTIERS_B = 'Indiquez un volume en litres entiers, de 0 à 200.';
const TROP_DE_A = "Le lot A n'a que 300 L : prenez-en 300 au plus.";

const assemblage = (total: string, resteA: string, resteB: string, trace: string) => ({
  'Volume assemblé': total,
  'Reste dans le lot A': resteA,
  'Reste dans le lot B': resteB,
  Traçabilité: trace,
});

test.describe('RCT-2 · l assemblage et sa trace', () => {
  for (const [a, b, attendu] of [
    ['120', '80', assemblage('200 L', '180 L', '120 L', '120 L du lot A, 80 L du lot B')],
    ['300', '200', assemblage('500 L', '0 L', '0 L', '300 L du lot A, 200 L du lot B')],
    ['120', '12,5', ENTIERS_B],
    ['120', '−5', ENTIERS_B],
    ['120', '-5', ENTIERS_B],
    ['abc', '80', 'Indiquez un volume en litres entiers, de 0 à 300.'],
    ['301', '80', TROP_DE_A],
    ['120', '250', "Le lot B n'a que 200 L : prenez-en 200 au plus."],
    ['120', '', DEUX_LOTS],
    ['0', '80', DEUX_LOTS],
    ['', '', DEUX_LOTS],
    ['301', '12,5', ENTIERS_B],
    ['301', '', TROP_DE_A],
  ] as const) {
    const issue = typeof attendu === 'string' ? 'refus seul' : 'assemblage et trace';
    test(`RCT-2 · A « ${a} », B « ${b} » : ${issue}`, async ({ page }) => {
      await ouvrirLaDemo(page, 'gestion-de-chais');
      await saisir(page, { 'Lot A, en litres': a, 'Lot B, en litres': b });

      await expect(leResultatEst(page, attendu)).toPass({ timeout: 5000 });
    });
  }
});
