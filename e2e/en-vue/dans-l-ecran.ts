import { expect, test, type Locator, type Page } from '@playwright/test';
import { DANS_L_ECRAN, ECRANS, placeDe } from './bornes';

export function surChaqueEcran(corps: () => void): void {
  for (const { nom, viewport } of ECRANS) {
    test.describe(nom, () => {
      test.use({ viewport });
      corps();
    });
  }
}

export async function attendreLaFinDuDefilement(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = (): Promise<void> => new Promise((fin) => setTimeout(fin, 300));
    let depart = scrollY;
    await pause();
    while (scrollY !== depart) {
      depart = scrollY;
      await pause();
    }
  });
}

export async function poserAuBasDeLEcran(page: Page, cible: Locator): Promise<void> {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.timeline === document.timeline &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((animation) => animation.finished),
    ),
  );
  await attendreLaFinDuDefilement(page);
  await cible.evaluate((element) => {
    const bandeau = document.querySelector('.cookie-banner');
    const basVisible = bandeau ? bandeau.getBoundingClientRect().top : innerHeight;
    scrollBy({ top: element.getBoundingClientRect().bottom - basVisible + 4, behavior: 'instant' });
  });
  await attendreLaFinDuDefilement(page);
}

export async function attendreDansLEcran(page: Page, cible: Locator): Promise<void> {
  await expect.poll(() => placeDe(cible)).toBe(DANS_L_ECRAN);
  await attendreLaFinDuDefilement(page);
  expect(await placeDe(cible)).toBe(DANS_L_ECRAN);
}
