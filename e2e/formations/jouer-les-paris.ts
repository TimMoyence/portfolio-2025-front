import { expect, type Locator, type Page } from '@playwright/test';

export const NIVEAUX_JOUES: Readonly<Record<string, number>> = {
  'prompt-grand-public': 6,
  'prompt-decideurs': 6,
  'prompt-developpeurs': 5,
  'ia-contredit-ia-decideurs': 5,
  'ia-contredit-ia-developpeurs': 5,
};

export const pariNumero = (page: Page, rang: number): Locator => page.locator('.pari').nth(rang);

const boutonDePari = (pari: Locator): Locator => pari.locator('.pari__parier');

export async function repondre(pari: Locator, reponses: readonly number[]): Promise<void> {
  await expect(pari).toBeVisible();
  const curseur = pari.locator('input[type="range"]');
  if ((await curseur.count()) > 0) {
    await curseur.press('ArrowRight');
    await curseur.press('ArrowLeft');
    await curseur.press('ArrowLeft');
    return;
  }
  for (const [rang, question] of (await pari.locator('fieldset').all()).entries()) {
    await question
      .getByRole('radio')
      .nth(reponses[rang] ?? reponses[0])
      .check();
  }
}

export async function poserLePari(
  page: Page,
  rang: number,
  option: number | readonly number[],
): Promise<void> {
  const pari = pariNumero(page, rang);
  await repondre(pari, typeof option === 'number' ? [option] : option);
  await boutonDePari(pari).click();
  await expect(pari.locator('.pari__resultat')).toBeVisible();
}

export async function poserTousLesParis(page: Page): Promise<number> {
  const total = await page.locator('.pari').count();
  for (let rang = 0; rang < total; rang += 1) await poserLePari(page, rang, 0);
  return total;
}

export async function deciderDeChanger(page: Page, rang: number, libelle: string): Promise<void> {
  await pariNumero(page, rang).getByRole('button', { name: libelle }).click();
}
