import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { zArticleListResponseDto } from '../../../contrat/zod.gen';
import type { PublishedArticle } from '../../../src/app/core/models/article.model';
import { buildPublishedArticle } from '../../../src/testing/factories/article.factory';
import { API_BASE, intercepterApi, servirJson, servirSansContenu } from '../../fixtures';
import { attendreAngular } from '../../vitrine/ouvrir';

export const enLecture = (page: Page): Locator => page.locator('main .papier');

const clarteDuFond = (cible: Locator): Promise<number> =>
  cible.evaluate((element) => {
    const [rouge, vert, bleu, voile = 1] = (
      getComputedStyle(element).backgroundColor.match(/[\d.]+/g) ?? []
    ).map(Number);
    return voile === 1 ? Math.round((rouge + vert + bleu) / 3) : 0;
  });

export async function exigerLaLectureClaire(page: Page): Promise<void> {
  await expect(enLecture(page).first()).toBeVisible();
  expect(await clarteDuFond(enLecture(page).first())).toBeGreaterThan(220);
}

export const lisible = (texte: string): string => texte.replace(/\s+/g, ' ').trim();

export const textesDe = async (cible: Locator): Promise<readonly string[]> =>
  (await cible.allTextContents()).map(lisible);

export const montantsDe = async (cible: Locator): Promise<readonly number[]> => {
  const avantChaqueEuro = lisible((await cible.textContent()) ?? '')
    .split('€')
    .slice(0, -1);
  return [
    ...new Set(
      avantChaqueEuro.map((texte) => Number(/[\d ]{1,12}$/.exec(texte)?.[0].replaceAll(' ', ''))),
    ),
  ];
};

export const edition = (jour: string, titre: string): PublishedArticle =>
  buildPublishedArticle({
    slug: `morning-brief-${jour}`,
    title: titre,
    published_at: `${jour}T05:15:00.000Z`,
    updated_at: `${jour}T05:15:00.000Z`,
  });

const servirLeJournal =
  (...editions: readonly PublishedArticle[]) =>
  async (route: Route, chemin: string): Promise<void> => {
    if (`${new URL(API_BASE).origin}${chemin}` === `${API_BASE}/articles`) {
      await servirJson(route, zArticleListResponseDto, {
        items: [...editions],
        next_cursor: null,
      });
      return;
    }
    await servirSansContenu(route);
  };

export async function ouvrirAvecLeJournal(
  page: Page,
  chemin: string,
  ...editions: readonly PublishedArticle[]
): Promise<void> {
  await intercepterApi(page, servirLeJournal(...editions));
  await page.goto(chemin);
  await attendreAngular(page);
}

export async function ouvrirSurSonFormulaire(
  page: Page,
  chemin: string,
  premierChamp: string,
): Promise<void> {
  await page.goto(chemin);
  await attendreAngular(page);
  await exigerLaLectureClaire(page);
  await expect(enLecture(page).locator(`form ${premierChamp}`)).toBeVisible();
}
