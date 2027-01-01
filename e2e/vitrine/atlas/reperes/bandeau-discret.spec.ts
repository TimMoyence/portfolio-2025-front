import { expect, type Locator } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { test } from '../../../taille-du-texte/navigateur-regle';
import { ouvrir, sansContenu } from '../../ouvrir';

test.use({ isMobile: true, hasTouch: true });

const TELEPHONES = [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 664 },
];

const boite = async (cible: Locator) => {
  const mesuree = await cible.boundingBox();
  if (!mesuree) throw new Error('élément sans boîte à l’écran');
  return mesuree;
};

const VERSIONS = [
  {
    langue: 'français',
    adresse: () => '/',
    bouton: 'Parler de mon site',
    promesse: /aucun cookie de mesure d’audience ni de publicité/,
  },
  {
    langue: 'anglais',
    adresse: () => `${baseAnglaise}/en`,
    bouton: 'Talk about my website',
    promesse: /no audience measurement or advertising cookies/,
  },
] as const;

for (const { langue, adresse, bouton, promesse } of VERSIONS) {
  test(`REP-1 · le bandeau laisse voir le bouton principal · ${langue}`, async ({ page }) => {
    exigerLaPorteSsr({ anglaise: langue === 'anglais' });
    await page.setViewportSize(TELEPHONES[0]);
    await sansContenu(page);
    await ouvrir(page, adresse());
    const bandeau = page.locator('.cookie-banner');
    await expect(bandeau).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    for (const telephone of TELEPHONES) {
      await page.setViewportSize(telephone);
      const appel = await boite(page.locator('.ouverture').getByRole('link', { name: bouton }));
      const { x, y, width } = await boite(bandeau);

      expect(appel.y + appel.height, `${telephone.width} px`).toBeLessThanOrEqual(y);
      expect({ x, width }).toEqual({ x: 0, width: telephone.width });
    }
    await expect(bandeau).toContainText(promesse);
    await expect(bandeau).toHaveCSS('background-color', /^rgb\(/);
  });
}

for (const taille of [24, 32] as const) {
  test(`REP-1 · le bandeau laisse voir le bouton principal · texte du navigateur à ${taille} px, « J’ai compris » entier`, async ({
    enTexteDe,
  }) => {
    const bords = await enTexteDe(taille, async (page) => {
      await sansContenu(page);
      await ouvrir(page, '/');
      const compris = page.getByTestId('bandeau-cookies-compris');
      await expect(compris).toBeVisible();
      const lus = [];
      for (const largeur of [320, 360, 390]) {
        await page.setViewportSize({ width: largeur, height: 800 });
        const { x, width } = await boite(compris);
        lus.push({ largeur, dedans: x >= 0 && x + width <= largeur });
      }
      return lus;
    });

    expect(bords).toEqual([320, 360, 390].map((largeur) => ({ largeur, dedans: true })));
  });
}

test('BAN-2 · le bandeau arrive même si le navigateur n est jamais au repos', async ({ page }) => {
  await page.addInitScript(() => {
    window.requestIdleCallback = () => 0;
  });
  await page.goto('/');

  await expect(page.locator('.cookie-banner')).toBeVisible({ timeout: 10_000 });
});
