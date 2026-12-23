import { expect, test, type Page } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { attendreAngular, sansContenu } from '../../ouvrir';
import { attendreLaVue, choix, ouvrirLeCiel } from './atlas';
import { placesDuTitreEtDuBouton } from './site-servi';

const ECRANS = [
  { width: 1440, height: 813 },
  { width: 1280, height: 720 },
  { width: 390, height: 664 },
  { width: 1366, height: 650 },
  { width: 1024, height: 700 },
  { width: 375, height: 667 },
  { width: 360, height: 640 },
];

const placeDans = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => {
    const bandeau = document.querySelector('.cookie-banner')?.getBoundingClientRect().top;
    const bas = bandeau ?? innerHeight;
    return ['.hero h1', '.hero-cta .btn-teal', '[role="group"].choix-de-la-vue'].filter(
      (selecteur) => {
        const cadre = document.querySelector(selecteur)?.getBoundingClientRect();
        return (
          cadre === undefined ||
          cadre.height === 0 ||
          cadre.top < 0 ||
          cadre.left < 0 ||
          cadre.right > innerWidth ||
          cadre.bottom > bas
        );
      },
    );
  });

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('ACC-1 · promesse, bouton et choix Ciel / Liste au premier écran', () => {
  for (const [langue, chemin] of [
    ['français', () => '/'],
    ['anglais', () => `${baseAnglaise}/en`],
  ] as const) {
    test(`ACC-1 · ${langue} : les trois entiers au-dessus du bandeau, sans défilement horizontal`, async ({
      page,
    }) => {
      exigerLaPorteSsr({ anglaise: langue === 'anglais' });
      await ouvrirLeCiel(page, { chemin: chemin() });
      await expect(page.locator('.cookie-banner')).toBeVisible();

      for (const ecran of ECRANS) {
        await page.setViewportSize(ecran);
        await expect(choix(page)).toBeVisible();
        expect(await placeDans(page), `coupés à ${ecran.width} px`).toEqual([]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `${ecran.width} px`,
        ).toBe(true);
      }
    });
  }

  for (const width of [390, 1440]) {
    test(`ACC-1 · ${width} px : au clavier, le focus suit l ordre lu`, async ({ page }) => {
      await page.setViewportSize({ width, height: 813 });
      await ouvrirLeCiel(page);
      await page.locator('.hero-cta .btn-teal').focus();
      const places: { rang: number; gauche: number }[] = [];
      for (let pas = 0; pas < 4; pas++) {
        places.push(
          await page.evaluate(() => {
            const { left, top, bottom } = document.activeElement!.getBoundingClientRect();
            return { rang: Math.round((top + bottom) / 2 / 20), gauche: left };
          }),
        );
        await page.keyboard.press('Tab');
      }

      expect(places).toEqual(
        [...places].sort((un, autre) => un.rang - autre.rang || un.gauche - autre.gauche),
      );
    });
  }

  for (const ecran of ECRANS) {
    test(`ACC-1 · ${ecran.width} px : du HTML servi au ciel, ni le titre ni le bouton ne bougent`, async ({
      browser,
      page,
    }) => {
      exigerLaPorteSsr();
      const servie = await browser.newPage({ javaScriptEnabled: false, viewport: ecran });
      await servie.goto(`${baseSsr}/fr`);
      await servie.waitForLoadState('networkidle');
      const avant = await placesDuTitreEtDuBouton(servie);
      await servie.close();

      await page.setViewportSize(ecran);
      await sansContenu(page);
      await page.goto(`${baseSsr}/fr`);
      await attendreAngular(page);
      await attendreLaVue(page, 'ciel');
      await page.evaluate(() => document.fonts.ready);

      expect(await placesDuTitreEtDuBouton(page)).toEqual(avant);
    });
  }
});
