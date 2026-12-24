import { expect, test, type Page } from '@playwright/test';
import { zPublishedArticleResponseDto } from '../../../../contrat/zod.gen';
import { buildRecitDuMatin } from '../../../../src/testing/factories/article.factory';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { intercepterApi, servirJson, servirSansContenu } from '../../../fixtures';
import {
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrirALaTaille,
  pixelALEcran,
  sansAnimationNiContenu,
} from '../../ouvrir';
import { JUILLET, atlas, ouvrirLeCiel } from '../accueil/atlas';

const ARTICLE = buildRecitDuMatin({ slug: 'recit-jusqu-a-l-aube' });
const MENTHE = 'rgb(169, 229, 216)';
const TEXTE_ATTENUE = 'rgba(255, 255, 255, 0.6)';

const placer = async (page: Page, selecteur: string, y: number): Promise<void> => {
  await page
    .locator(selecteur)
    .first()
    .evaluate((element, haut) => {
      scrollTo({ top: element.getBoundingClientRect().top + scrollY - haut, behavior: 'instant' });
    }, y);
};

const cielAuBord = async (page: Page, y: number): Promise<readonly number[]> => {
  const lus: (readonly number[])[] = [];
  const { width } = page.viewportSize()!;
  for (const x of [2, 10, 18, width - 18, width - 2]) lus.push(await pixelALEcran(page, { x, y }));
  return lus.sort((un, autre) => un[0] + un[1] + un[2] - autre[0] - autre[1] - autre[2])[2];
};

const lueurAuDessusDesToits = async (page: Page): Promise<readonly number[]> => {
  const toits = page.locator('.cta app-toits-de-bordeaux');
  await toits.scrollIntoViewIfNeeded();
  const { y } = (await toits.boundingBox())!;
  return cielAuBord(page, Math.round(y));
};

sansAnimationNiContenu();

test.describe('AUB-1 · la nuit avance jusqu à l aube', () => {
  for (const taille of [ORDINATEUR, TELEPHONE]) {
    test(`AUB-1 · accueil, ${taille.width} px : nuit au problème, crépuscule aux questions, aube sur Bordeaux`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, '/', taille);
      await placer(page, '.probleme', 200);
      const [, , bleuDeNuit] = await cielAuBord(page, 400);
      await placer(page, 'app-asili-faq', 200);
      const [, , bleuDuCrepuscule] = await cielAuBord(page, 400);
      const [rouge, , bleu] = await lueurAuDessusDesToits(page);

      expect(bleuDeNuit).toBeLessThan(45);
      expect(bleuDuCrepuscule).toBeGreaterThan(bleuDeNuit + 25);
      expect(rouge).toBeGreaterThan(180);
      expect(rouge).toBeGreaterThan(bleu + 50);
      expect(await debordement(page)).toBeLessThanOrEqual(0);
    });

    for (const chemin of [
      '/',
      '/offer',
      '/projets',
      '/presentation',
      '/articles',
      `/articles/${ARTICLE.slug}`,
    ]) {
      test(`AUB-1 · ${chemin}, ${taille.width} px : l appel final se lit sur l aube, d un bord à l autre`, async ({
        page,
      }) => {
        await intercepterApi(page, (route, demande) =>
          demande.endsWith(`/articles/${ARTICLE.slug}`)
            ? servirJson(route, zPublishedArticleResponseDto, ARTICLE)
            : servirSansContenu(route),
        );
        await ouvrirALaTaille(page, chemin, taille);
        const bande = page.locator('.cta');
        expect(Math.round((await bande.boundingBox())!.width)).toBe(taille.width);
        for (const [texte, couleur] of [
          ['.cta-kicker', MENTHE],
          ['.cta-title', TEXTE_ATTENUE],
          ['.cta-actions', TEXTE_ATTENUE],
        ]) {
          await placer(page, `.cta ${texte}`, 300);
          const { y, height } = (await page.locator(`.cta ${texte}`).boundingBox())!;
          const fond = await cielAuBord(page, Math.min(taille.height - 1, Math.round(y + height)));
          expect(rapportDeContraste(couleur, `rgb(${fond.join(', ')})`), texte).toBeGreaterThan(
            4.5,
          );
        }
      });
    }
  }
});

test.describe('AUB-2 · les étapes forment une constellation', () => {
  for (const [chemin, etapes] of [
    ['/', 5],
    ['/projets', 4],
  ] as const) {
    test(`AUB-2 · ${chemin} sur ordinateur : des hauteurs inégales, la dernière au plus haut`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, chemin, ORDINATEUR);
      const hauts = await page
        .locator('app-asili-method .num')
        .evaluateAll((ronds) => ronds.map((rond) => Math.round(rond.getBoundingClientRect().top)));

      expect(hauts).toHaveLength(etapes);
      expect(new Set(hauts).size).toBe(etapes);
      expect(Math.max(...hauts) - Math.min(...hauts)).toBeGreaterThanOrEqual(90);
      expect(hauts.at(-1)).toBe(Math.min(...hauts));
    });
  }
});

test('AUB-3 · sur ordinateur, le portrait va jusqu au bord et prend la hauteur de l écran', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/', ORDINATEUR);
  const portrait = (await page.locator('.guide app-portrait').boundingBox())!;

  expect(Math.round(portrait.x + portrait.width)).toBe(ORDINATEUR.width);
  expect(portrait.height).toBeGreaterThanOrEqual(ORDINATEUR.height * 0.95);
  expect(portrait.width).toBeGreaterThanOrEqual(ORDINATEUR.width * 0.45);
});

for (const taille of [
  ORDINATEUR,
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1280, height: 1024 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
]) {
  test(`AUB-3 · ${taille.width} × ${taille.height} : la photo n est jamais agrandie au-delà de son fichier`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/', taille);
    const photo = page.locator('.guide app-portrait img');
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.complete)).toBe(true);
    const { peinte, servie } = await photo.evaluate((image: HTMLImageElement) => {
      const { width, height } = image.getBoundingClientRect();
      const { naturalWidth, naturalHeight } = image;
      return {
        peinte: Math.max(width, (height * naturalWidth) / naturalHeight),
        servie: Number(image.currentSrc.split('/').at(-1)?.replace('.webp', '')),
      };
    });

    expect(servie).toBeGreaterThanOrEqual(Math.floor(peinte));
  });
}

test('AUB-4 · la page défile sous la souris : l aperçu du projet reste à l écran', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 813 });
  await ouvrirLeCiel(page, { instant: JUILLET });
  const lien = atlas(page).getByRole('link', { name: /^AtlanticBike/ });
  await lien.evaluate((element) => {
    scrollBy({ top: element.getBoundingClientRect().top - 240, behavior: 'instant' });
  });
  const { x, y, width, height } = (await lien.boundingBox())!;
  expect(Math.round(y)).toBe(240);
  expect(height).toBeGreaterThan(130);
  await page.mouse.move(x + width / 2, y + 10);
  const apercu = atlas(page).locator('.atlas__apercu');
  await expect(apercu).toContainText('AtlanticBike');
  expect((await apercu.boundingBox())!.y).toBeLessThan(y);

  await page.mouse.wheel(0, 100);

  await expect.poll(async () => Math.round((await lien.boundingBox())!.y)).toBe(140);
  await expect(apercu).toContainText('AtlanticBike');
  await expect.poll(async () => (await apercu.boundingBox())!.y).toBeGreaterThanOrEqual(97);
});
