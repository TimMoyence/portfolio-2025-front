import { expect, test, type Page } from '@playwright/test';
import { zPublishedArticleResponseDto } from '../../../contrat/zod.gen';
import {
  buildPublishedArticle,
  buildRecitDuMatin,
  SOURCES_DU_RECIT,
} from '../../../src/testing/factories/article.factory';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { attendreAngular, debordement, ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { enLecture, exigerLaLectureClaire, textesDe } from '../vitrine/lecture';

const RECIT = buildRecitDuMatin({ slug: 'recit-du-quai' });
const SANS_SECTIONS = buildPublishedArticle({
  slug: 'veille-simple',
  title: 'Veille simple',
  content_markdown: 'Un paragraphe.',
  sources: [SOURCES_DU_RECIT.shot],
});

const ouvrirLEdition = async (page: Page, slug: string): Promise<void> => {
  await intercepterApi(page, async (route, chemin) => {
    const servie = [RECIT, SANS_SECTIONS].find((article) =>
      chemin.endsWith(`/articles/${article.slug}`),
    );
    if (servie) {
      await servirJson(route, zPublishedArticleResponseDto, servie);
    } else if (chemin.includes('/articles/')) {
      await servirRefus(route, 404, { title: 'Not Found', status: 404 });
    } else {
      await servirSansContenu(route);
    }
  });
  await page.goto(`/articles/${slug}`);
  await attendreAngular(page);
};

test.describe('JOU-2 · une édition se lit en entier', () => {
  for (const fenetre of [ORDINATEUR, TELEPHONE]) {
    test(`JOU-2 · le titre en tête, puis la lecture claire, à ${fenetre.width} px`, async ({
      page,
    }) => {
      await page.setViewportSize(fenetre);
      await ouvrirLEdition(page, RECIT.slug);
      const tete = page.locator('app-asili-hero');
      await expect(tete.getByRole('heading', { level: 1 })).toHaveText(RECIT.title);
      await exigerLaLectureClaire(page);

      await expect(tete.locator('time')).toHaveAttribute('datetime', RECIT.published_at);
      await expect(tete.getByRole('link', { name: 'Tous les articles' })).toHaveAttribute(
        'href',
        '/articles',
      );
      expect(await debordement(page)).toBe(0);
    });
  }

  test('JOU-2 · chaque partie est au sommaire et chaque source se suit', async ({ page }) => {
    await ouvrirLEdition(page, RECIT.slug);
    const lecture = enLecture(page).first();
    const sommaire = lecture.locator('#sommaire-liste a');

    await expect(sommaire).toHaveCount(8);
    const auSommaire = await textesDe(sommaire);
    expect(await textesDe(lecture.locator('.recit__partie > h2'))).toEqual(auSommaire);
    for (const { url } of Object.values(SOURCES_DU_RECIT)) {
      await expect(lecture.locator(`.recit a[href="${url}"]`)).not.toHaveCount(0);
    }
  });

  test('JOU-2 · jamais une image sans son crédit', async ({ page }) => {
    await ouvrirLEdition(page, RECIT.slug);
    const images = enLecture(page).first().locator('figure:has(img)');

    await expect(images).toHaveCount(2);
    expect(await textesDe(images.locator('figcaption'))).toEqual(['© Anthropic', '© TechCrunch']);
  });

  test('JOU-2 · une édition sans parties garde son texte et ses sources', async ({ page }) => {
    await ouvrirLEdition(page, SANS_SECTIONS.slug);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Veille simple');
    await exigerLaLectureClaire(page);

    await expect(enLecture(page).getByText('Un paragraphe.')).toBeVisible();
    await expect(enLecture(page).getByRole('link', { name: 'TechCrunch' })).toHaveAttribute(
      'href',
      SOURCES_DU_RECIT.shot.url,
    );
  });

  test('JOU-2 · une adresse inconnue le dit et ramène au Journal', async ({ page }) => {
    await ouvrirLEdition(page, 'jamais-parue');
    const absence = page.getByRole('alert');

    await expect(absence.getByRole('heading', { level: 1 })).toHaveText('Article introuvable');
    await expect(absence.getByRole('link', { name: 'Retour aux articles' })).toHaveAttribute(
      'href',
      '/articles',
    );
    await expect(absence.locator('app-asili-hero')).toBeVisible();
  });
});
