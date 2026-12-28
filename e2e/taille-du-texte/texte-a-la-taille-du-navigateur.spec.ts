import { expect, test, type Page, type ViewportSize } from '@playwright/test';
import {
  zAuthResponseDto as sessionServie,
  zPublishedArticleResponseDto as articleServi,
  zUserResponseDto as utilisateurServi,
} from '../../contrat/zod.gen';
import { buildRecitDuMatin } from '../../src/testing/factories/article.factory';
import { intercepterApi, MOCK_SESSION, servirJson, servirSansContenu } from '../fixtures';
import { ouvrir, ouvrirLeTiroirDeplie } from '../vitrine/ouvrir';
import { PAGES_A_HEROS, tailleDe } from './pages-a-heros';

const ARTICLE = buildRecitDuMatin();

const PAGES = [
  ...PAGES_A_HEROS,
  '/formations',
  '/formations/prompt-grand-public',
  '/projets/atlanticbike',
  `/articles/${ARTICLE.slug}`,
  '/terms',
  '/privacy',
  '/login',
  '/register',
  '/forgot-password',
  '/profil',
  '/adresse-inconnue',
];

const TELEPHONE = { width: 390, height: 844 };
const TRES_GRAND_ECRAN = { width: 2560, height: 1440 };
const ORDINATEUR = { width: 1677, height: 855 };

const servirLeSite = (page: Page): Promise<void> =>
  intercepterApi(page, async (route, chemin) => {
    if (chemin.endsWith('/auth/refresh')) await servirJson(route, sessionServie, MOCK_SESSION);
    else if (chemin.endsWith('/auth/me'))
      await servirJson(route, utilisateurServi, MOCK_SESSION.user);
    else if (chemin.endsWith(`/articles/${ARTICLE.slug}`))
      await servirJson(route, articleServi, ARTICLE);
    else await servirSansContenu(route);
  });

const ouvrirEn = async (page: Page, fenetre: ViewportSize, chemin = '/'): Promise<void> => {
  await page.setViewportSize(fenetre);
  await ouvrir(page, chemin);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
};

const poserLaRacine = (page: Page, taille: 16 | 20): Promise<void> =>
  page.evaluate((px) => {
    document.documentElement.style.fontSize = `${px}px`;
  }, taille);

const textesQuiNeSuiventPas = (page: Page): Promise<{ lus: number; fautifs: string[] }> =>
  page.evaluate(() => {
    const racine = document.documentElement;
    const textes = [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (element) =>
        element.getClientRects().length > 0 &&
        (element.matches('input, textarea, select') ||
          [...element.childNodes].some(
            (noeud) => noeud.nodeType === Node.TEXT_NODE && noeud.textContent?.trim() !== '',
          )),
    );
    const relever = (taille: number): number[] => {
      racine.style.fontSize = `${taille}px`;
      return textes.map((element) => parseFloat(getComputedStyle(element).fontSize));
    };
    const normales = relever(16);
    const agrandies = relever(20);
    return {
      lus: textes.length,
      fautifs: [
        ...new Set(
          textes.flatMap((element, rang) =>
            Math.abs(agrandies[rang] / normales[rang] - 1.25) < 0.001
              ? []
              : [
                  `${element.tagName.toLowerCase()}.${String(element.className)} : ${normales[rang]} → ${agrandies[rang]}`,
                ],
          ),
        ),
      ],
    };
  });

test.describe('REM-1 · chaque texte suit la taille du navigateur', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test.beforeEach(({ page }) => servirLeSite(page));

  for (const chemin of PAGES) {
    test(`REM-1 · ${chemin} : chaque texte grandit d un quart, sur téléphone et sur très grand écran`, async ({
      page,
    }) => {
      await ouvrirEn(page, TELEPHONE, chemin);
      await expect(page.locator('.cookie-banner')).toBeVisible();

      for (const fenetre of [TELEPHONE, TRES_GRAND_ECRAN]) {
        await page.setViewportSize(fenetre);
        const { lus, fautifs } = await textesQuiNeSuiventPas(page);
        expect(lus).toBeGreaterThan(20);
        expect.soft(fautifs, `${chemin} en ${fenetre.width} px`).toEqual([]);
      }
    });
  }

  test('REM-1 · le tiroir du téléphone suit la taille du navigateur', async ({ page }) => {
    await ouvrirEn(page, TELEPHONE);
    await ouvrirLeTiroirDeplie(page);

    expect((await textesQuiNeSuiventPas(page)).fautifs).toEqual([]);
  });

  test('REM-1 · texte courant, surtitre et bouton : mêmes tailles au réglage normal, un quart de plus à 20 px', async ({
    page,
  }) => {
    await ouvrirEn(page, ORDINATEUR);
    const relever = async (): Promise<number[]> => [
      await tailleDe(page, 'body'),
      await tailleDe(page, '.hero .kicker'),
      await tailleDe(page, '.hero-cta .btn'),
    ];

    expect(await relever()).toEqual([17, 12, 15]);
    await poserLaRacine(page, 20);
    expect(await relever()).toEqual([21.25, 15, 18.75]);

    await page.setViewportSize(TELEPHONE);
    expect(await tailleDe(page, 'body')).toBe(20);
    await poserLaRacine(page, 16);
    expect(await tailleDe(page, 'body')).toBe(16);
  });

  test('REM-1 · entre ses bornes, un titre fluide ne rétrécit pas', async ({ page }) => {
    await ouvrirEn(page, { width: 1280, height: 720 });

    expect(await tailleDe(page, '.projects-head__title')).toBe(64);
    await poserLaRacine(page, 20);
    expect(await tailleDe(page, '.projects-head__title')).toBe(64);

    await page.setViewportSize(TRES_GRAND_ECRAN);
    expect([await tailleDe(page, '.hero h1'), await tailleDe(page, '.hero .lead')]).toEqual([
      100, 25,
    ]);
  });

  test('REM-1 · le titre de la page introuvable passe de 36 à 45 px sur téléphone', async ({
    page,
  }) => {
    await ouvrirEn(page, TELEPHONE, '/adresse-inconnue');

    expect(await tailleDe(page, '[data-testid="not-found-title"]')).toBe(36);
    await poserLaRacine(page, 20);
    expect(await tailleDe(page, '[data-testid="not-found-title"]')).toBe(45);
  });
});
