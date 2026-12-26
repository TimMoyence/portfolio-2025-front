import { test as base, type BrowserContextOptions, type Page } from '@playwright/test';

type JouerEnTexteDe = <T>(
  taille: 16 | 20 | 24 | 32,
  jouer: (page: Page) => Promise<T>,
  appareil?: BrowserContextOptions,
) => Promise<T>;

export const test = base.extend<{ enTexteDe: JouerEnTexteDe }>({
  enTexteDe: async ({ playwright, baseURL, launchOptions }, use) => {
    await use(async (taille, jouer, appareil = {}) => {
      const navigateur = await playwright.chromium.launch({
        args: [...(launchOptions.args ?? []), `--blink-settings=defaultFontSize=${taille}`],
      });
      try {
        return await jouer(await navigateur.newPage({ baseURL, locale: 'fr-FR', ...appareil }));
      } finally {
        await navigateur.close();
      }
    });
  },
});
