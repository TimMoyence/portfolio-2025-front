import { expect, test } from '@playwright/test';
import { demonstration, leResultatEst, ouvrirLaDemo, saisir } from './demonstration';

const DE_1_A_10 = 'Choisissez de 1 à 10 vélos.';
const DEUX_DATES = 'Choisissez une date de début et une date de fin.';
const FIN_TROP_TOT = 'La fin doit suivre le début : choisissez une date plus tardive.';

test.describe('RCT-4 · le devis suit les vélos et les jours', () => {
  test('RCT-4 · dates de départ fixes, quel que soit le jour de la visite', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2031-01-05T10:00:00Z'));
    await ouvrirLaDemo(page, 'atlanticbike');

    await expect(demonstration(page).getByLabel('Début')).toHaveValue('2027-07-12');
    await expect(demonstration(page).getByLabel('Fin')).toHaveValue('2027-07-14');
    await expect(leResultatEst(page, { Durée: '3 jours', Total: '90 €' })).toPass({
      timeout: 5000,
    });
  });

  for (const [velos, debut, fin, attendu] of [
    ['2', '2027-07-12', '2027-07-14', { Durée: '3 jours', Total: '90 €' }],
    ['1', '2027-07-12', '2027-07-12', { Durée: '1 jour', Total: '15 €' }],
    ['1', '2027-10-30', '2027-11-01', { Durée: '3 jours', Total: '45 €' }],
    ['10', '2027-03-27', '2027-03-29', { Durée: '3 jours', Total: '450 €' }],
    ['0', '2027-07-12', '2027-07-14', DE_1_A_10],
    ['11', '2027-07-12', '2027-07-14', DE_1_A_10],
    ['1,5', '2027-07-12', '2027-07-14', DE_1_A_10],
    ['', '2027-07-12', '2027-07-14', DE_1_A_10],
    ['0', '2027-07-12', '2027-07-11', DE_1_A_10],
    ['2', '', '2027-07-14', DEUX_DATES],
    ['2', '2027-07-12', '', DEUX_DATES],
    ['2', '2027-07-12', '2027-07-11', FIN_TROP_TOT],
  ] as const) {
    const issue = typeof attendu === 'string' ? 'refus seul' : attendu.Total;
    test(`RCT-4 · « ${velos} » vélo du « ${debut} » au « ${fin} » : ${issue}`, async ({ page }) => {
      await ouvrirLaDemo(page, 'atlanticbike');
      await saisir(page, { 'Nombre de vélos': velos, Début: debut, Fin: fin });

      await expect(leResultatEst(page, attendu)).toPass({ timeout: 5000 });
    });
  }

  test('RCT-4 · en anglais, 2 vélos et 3 jours : €90', async ({ page }) => {
    await ouvrirLaDemo(page, 'atlanticbike', 'en');

    await expect(leResultatEst(page, { Duration: '3 days', Total: '€90' })).toPass({
      timeout: 5000,
    });
  });
});
