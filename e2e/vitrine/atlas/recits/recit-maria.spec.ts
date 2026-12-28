import { expect, test, type Page } from '@playwright/test';
import { demonstration, leResultatEst, ouvrirLaDemo } from './demonstration';

const EQUIPE = 0;
const CAP = 1;
const ATTENTE = 'Répondez aux trois questions pour voir votre orientation.';
const CONCEPTION = { 'Votre orientation': 'Conception de formations' };
const COACHING = { 'Votre orientation': 'Coaching' };

const repondre = (page: Page, question: number, reponse: number): Promise<void> =>
  demonstration(page).getByRole('group').nth(question).getByRole('radio').nth(reponse).check();

test.describe('RCT-3 · trois réponses, une orientation', () => {
  test.beforeEach(async ({ page }) => {
    await ouvrirLaDemo(page, 'maria-naumenko');
  });

  test('RCT-3 · trois questions à deux réponses, aucune cochée au départ', async ({ page }) => {
    await expect(demonstration(page).getByRole('group')).toHaveCount(3);
    await expect(demonstration(page).getByRole('radio')).toHaveCount(6);
    await expect(demonstration(page).getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(leResultatEst(page, ATTENTE)).toPass({ timeout: 5000 });
  });

  for (const [reponses, orientation] of [
    [[EQUIPE, EQUIPE, EQUIPE], CONCEPTION],
    [[CAP, CAP, CAP], COACHING],
    [[EQUIPE, CAP, EQUIPE], CONCEPTION],
    [[CAP, EQUIPE, CAP], COACHING],
  ] as const) {
    test(`RCT-3 · réponses ${reponses.join(', ')} : ${orientation['Votre orientation']}`, async ({
      page,
    }) => {
      await repondre(page, 0, reponses[0]);
      await repondre(page, 1, reponses[1]);
      await expect(leResultatEst(page, ATTENTE)).toPass({ timeout: 5000 });

      await repondre(page, 2, reponses[2]);
      await expect(leResultatEst(page, orientation)).toPass({ timeout: 5000 });
    });
  }

  test('RCT-3 · une réponse changée : l orientation suit', async ({ page }) => {
    for (const [question, reponse] of [EQUIPE, EQUIPE, CAP].entries())
      await repondre(page, question, reponse);
    await expect(leResultatEst(page, CONCEPTION)).toPass({ timeout: 5000 });

    await repondre(page, 0, CAP);
    await expect(leResultatEst(page, COACHING)).toPass({ timeout: 5000 });
  });
});
