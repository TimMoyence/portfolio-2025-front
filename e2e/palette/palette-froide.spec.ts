import { expect, test, type Route } from '@playwright/test';
import { zAuthResponseDto, zPublishedArticleResponseDto } from '../../contrat/zod.gen';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import { buildRecitDuMatin } from '../../src/testing/factories/article.factory';
import { teintesChaudes } from '../../src/testing/rendu/teintes-chaudes';
import { intercepterApi, MOCK_SESSION, servirJson, servirSansContenu } from '../fixtures';
import { FICHES_DES_PROJETS, ouvrirEtParcourir } from '../sondes-de-style';
import { ouvrirLeTiroirDeplie } from '../vitrine/ouvrir';
import { BLANC_FROID, teintesDeLaPage } from './blanc-froid';

const ARTICLE = buildRecitDuMatin({ slug: 'recit-en-blanc-froid' });

const ROUTES = [
  ...new Set([
    ...FICHES_DES_PROJETS,
    '/',
    '/offer',
    '/projets',
    '/articles',
    `/articles/${ARTICLE.slug}`,
    '/presentation',
    '/contact',
    '/growth-audit',
    '/formations',
    '/formations/cours',
    '/formations/digitale',
    ...FORMATIONS_EN_LIGNE.map(({ slug }) => `/formations/${slug}`),
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/newsletter/confirm',
    '/newsletter/unsubscribe',
    '/profil',
    '/terms',
    '/privacy',
    '/une-adresse-inconnue',
  ]),
];

const SONDES = [
  { style: 'background: rgb(143, 129, 105)', chaude: true },
  { style: 'background: rgba(230, 170, 70, 0.16)', chaude: true },
  { style: 'background: rgb(138, 94, 0); opacity: 0.15', chaude: true },
  { style: 'background: rgb(251, 234, 229)', chaude: false },
  { style: 'background: rgb(230, 170, 70)', chaude: false },
  { style: 'background: rgb(138, 95, 20)', chaude: false },
  { style: 'background: rgb(255, 255, 255)', chaude: false },
] as const;

const servir = (route: Route, chemin: string): Promise<void> => {
  if (chemin.endsWith('/auth/refresh')) return servirJson(route, zAuthResponseDto, MOCK_SESSION);
  if (chemin.endsWith(`/articles/${ARTICLE.slug}`)) {
    return servirJson(route, zPublishedArticleResponseDto, ARTICLE);
  }
  return servirSansContenu(route);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('PAL-1 · le site est sur blanc froid, sans beige ni brun chaud', () => {
  test.beforeEach(async ({ page }) => {
    await intercepterApi(page, servir);
  });

  for (const chemin of ROUTES) {
    test(`PAL-1 · ${chemin} : fond blanc froid, aucune teinte chaude`, async ({ page }) => {
      await ouvrirEtParcourir(page, chemin);

      await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
      expect(await teintesDeLaPage(page)).toEqual([]);
    });
  }

  test('PAL-1 · le relevé reconnaît un beige composé et laisse l erreur, les ors et le blanc', async ({
    page,
  }) => {
    await ouvrirEtParcourir(page, '/');
    const releves = await page.evaluate((sondes) => {
      const hote = document.createElement('div');
      hote.id = 'sondes';
      hote.style.cssText = 'background: rgb(246, 249, 252)';
      for (const { style } of sondes) {
        const sonde = document.createElement('div');
        sonde.style.cssText = `${style}; width: 10px; height: 10px`;
        hote.append(sonde);
      }
      document.body.append(hote);
      return sondes.length;
    }, SONDES);
    const chaudes: boolean[] = [];
    for (let rang = 0; rang < releves; rang++) {
      const vue = await page.locator('#sondes > div').nth(rang).evaluate(teintesChaudes);
      chaudes.push(vue.length > 0);
    }

    expect(chaudes).toEqual(SONDES.map(({ chaude }) => chaude));
    await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
  });

  test('PAL-1 · le texte posé sur l accent est blanc froid', async ({ page }) => {
    await ouvrirEtParcourir(page, '/');

    await expect(page.locator('main .btn-teal').first()).toHaveCSS('color', BLANC_FROID);
  });

  test('PAL-1 · menu Formation ouvert et bandeau de cookies affiché', async ({ page }) => {
    await ouvrirEtParcourir(page, '/');
    await expect(page.locator('app-cookie-banner > *').first()).toBeVisible();
    await page.locator('.asili-nav__links .asili-nav__trigger').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.asili-nav__links .asili-dropdown')).toHaveCSS('opacity', '1');

    expect(await teintesDeLaPage(page)).toEqual([]);
  });

  test.describe('sur un téléphone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('PAL-1 · tiroir ouvert', async ({ page }) => {
      await page.goto('/');
      await ouvrirLeTiroirDeplie(page);

      expect(await teintesDeLaPage(page)).toEqual([]);
    });
  });
});
