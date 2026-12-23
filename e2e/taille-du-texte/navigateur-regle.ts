import { test as base, type Page } from '@playwright/test';

type JouerEnTexteDe = <T>(
  taille: 16 | 20 | 24 | 32,
  jouer: (page: Page) => Promise<T>,
) => Promise<T>;

export const test = base.extend<{ enTexteDe: JouerEnTexteDe }>({
  enTexteDe: async ({ playwright, baseURL }, use) => {
    await use(async (taille, jouer) => {
      const navigateur = await playwright.chromium.launch({
        args: [`--blink-settings=defaultFontSize=${taille}`],
      });
      try {
        return await jouer(await navigateur.newPage({ baseURL, locale: 'fr-FR' }));
      } finally {
        await navigateur.close();
      }
    });
  },
});
