import { expect, test } from '@playwright/test';
import { leResultatEst, lireLeResultat, ouvrirLaDemo, saisir } from './demonstration';

const POSITIF = 'Indiquez un nombre positif.';
const PRIX_MINIMAL = "Indiquez un prix d'au moins 1 €.";
const SANS_VENTE = 'Sans vente, la marge ne se calcule pas : ajoutez une prestation.';
const DEMESURE = '9'.repeat(400);

const bilan = (montant: string, marge: string) => ({ Résultat: montant, Marge: marge });

const hypotheses = (prestations: string, prix: string, charges: string) => ({
  'Nombre de prestations': prestations,
  "Prix d'une prestation, en euros": prix,
  'Charges, en euros': charges,
});

test.describe('RCT-5 · résultat et marge suivent les hypothèses', () => {
  test.beforeEach(async ({ page }) => {
    await ouvrirLaDemo(page, 'zenfirst-renta');
  });

  for (const [prestations, prix, charges, attendu] of [
    ['40', '450', '12000', bilan('6 000 €', '33,3 %')],
    ['40', '450', '20000', bilan('−2 000 €', '−11,1 %')],
    ['40', '450', '0', bilan('18 000 €', '100,0 %')],
    ['40', '450', '12 000', bilan('6 000 €', '33,3 %')],
    ['10', '99,5', '0', bilan('995 €', '100,0 %')],
    ['0', '450', '12000', bilan('−12 000 €', SANS_VENTE)],
    ['40', '0', '12000', PRIX_MINIMAL],
    ['40', '0,99', '12000', PRIX_MINIMAL],
    ['', '450', '12000', POSITIF],
    ['40', '', '12000', POSITIF],
    ['40', '450', '-1', POSITIF],
    ['40', '450', 'abc', POSITIF],
    ['1,5', '450', '12000', 'Indiquez un nombre entier de prestations.'],
  ] as const) {
    const issue = typeof attendu === 'string' ? 'refus seul' : attendu.Résultat;
    test(`RCT-5 · « ${prestations} » à « ${prix} », charges « ${charges} » : ${issue}`, async ({
      page,
    }) => {
      await saisir(page, hypotheses(prestations, prix, charges));

      await expect(leResultatEst(page, attendu)).toPass({ timeout: 5000 });
    });
  }

  test('RCT-5 · nombres démesurés : jamais NaN ni Infinity', async ({ page }) => {
    await saisir(page, hypotheses(DEMESURE, DEMESURE, DEMESURE));

    expect(JSON.stringify(await lireLeResultat(page))).not.toMatch(/NaN|Infinity|∞/);
  });
});
