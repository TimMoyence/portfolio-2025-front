import { expect, type Locator, type Page } from '@playwright/test';

export const NIVEAUX_JOUES: Readonly<Record<string, number>> = {
  'prompt-grand-public': 6,
  'prompt-decideurs': 6,
  'prompt-developpeurs': 5,
  'ia-contredit-ia-decideurs': 5,
  'ia-contredit-ia-developpeurs': 5,
};

export const hypotheseNumero = (page: Page, rang: number): Locator =>
  page.locator('.hypothese').nth(rang);

const boutonDHypothese = (hypothese: Locator): Locator => hypothese.locator('.hypothese__valider');

export async function repondre(hypothese: Locator, reponses: readonly number[]): Promise<void> {
  await expect(hypothese).toBeVisible();
  const curseur = hypothese.locator('input[type="range"]');
  if ((await curseur.count()) > 0) {
    await curseur.press('ArrowRight');
    await curseur.press('ArrowLeft');
    await curseur.press('ArrowLeft');
    return;
  }
  for (const [rang, question] of (await hypothese.locator('fieldset').all()).entries()) {
    await question
      .getByRole('radio')
      .nth(reponses[rang] ?? reponses[0])
      .check();
  }
}

export async function poserLHypothese(
  page: Page,
  rang: number,
  option: number | readonly number[],
): Promise<void> {
  const hypothese = hypotheseNumero(page, rang);
  await repondre(hypothese, typeof option === 'number' ? [option] : option);
  await boutonDHypothese(hypothese).click();
  await expect(hypothese.locator('.hypothese__resultat')).toBeVisible();
}

export async function poserToutesLesHypotheses(page: Page): Promise<number> {
  const total = await page.locator('.hypothese').count();
  for (let rang = 0; rang < total; rang += 1) await poserLHypothese(page, rang, 0);
  return total;
}

export async function deciderDeChanger(page: Page, rang: number, libelle: string): Promise<void> {
  await hypotheseNumero(page, rang).getByRole('button', { name: libelle }).click();
}
