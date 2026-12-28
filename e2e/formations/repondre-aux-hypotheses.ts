import { expect, type Locator, type Page } from '@playwright/test';
import { ouvrirLEtape } from './etapes/ouvrir-l-etape';

export const A_CAS_REEL: Readonly<Record<string, number>> = {
  'automatiser-avec-ia': 3,
  'audit-seo-diy': 3,
  'prouver-son-code-avec-une-ia': 3,
};

export const A_ETUDES: Readonly<Record<string, number>> = {
  'prompt-grand-public': 6,
  'prompt-decideurs': 6,
  'prompt-developpeurs': 5,
  'ia-contredit-ia-decideurs': 5,
  'ia-contredit-ia-developpeurs': 5,
};

export const NIVEAUX_JOUES: Readonly<Record<string, number>> = { ...A_ETUDES, ...A_CAS_REEL };

export const hypotheseNumero = (page: Page, rang: number): Locator =>
  page.locator('.hypothese').nth(rang);

export const ouvrirLHypothese = (page: Page, rang: number): Promise<Locator> =>
  ouvrirLEtape(page, rang + 2);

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
  await ouvrirLHypothese(page, rang);
  const hypothese = hypotheseNumero(page, rang);
  await repondre(hypothese, typeof option === 'number' ? [option] : option);
  await boutonDHypothese(hypothese).click();
  await expect(hypothese.locator('.hypothese__resultat')).toBeVisible();
}

export const refaireNumero = (page: Page, rang: number): Locator =>
  hypotheseNumero(page, rang).locator('xpath=..').locator('.refaire');

export async function refaireLHypothese(page: Page, rang: number, option: number): Promise<void> {
  const refaire = refaireNumero(page, rang);
  await repondre(refaire, [option]);
  await refaire.getByRole('button', { name: 'Je valide' }).click();
  await expect(refaire.locator('.refaire__verdict')).toBeVisible();
}

export async function poserToutesLesHypotheses(page: Page): Promise<number> {
  const total = await page.locator('.hypothese').count();
  for (let rang = 0; rang < total; rang += 1) await poserLHypothese(page, rang, 0);
  return total;
}

export async function deciderDeChanger(page: Page, rang: number, libelle: string): Promise<void> {
  await ouvrirLHypothese(page, rang);
  await hypotheseNumero(page, rang).getByRole('button', { name: libelle }).click();
}
