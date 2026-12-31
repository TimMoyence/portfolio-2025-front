import { expect, test } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../src/testing/fixtures/slugs-des-realisations';
import { sansContenu } from '../../vitrine/ouvrir';
import { enLecture, exigerLaLectureClaire, textesDe } from './lecture';

const FAMILLES = [
  { titre: 'Sites web', slugs: SLUGS_DES_REALISATIONS.slice(0, 2) },
  { titre: 'Apps mobiles', slugs: SLUGS_DES_REALISATIONS.slice(2, 3) },
  { titre: 'Sur-mesure', slugs: SLUGS_DES_REALISATIONS.slice(3, 8) },
  { titre: 'Outils', slugs: SLUGS_DES_REALISATIONS.slice(8) },
];

test.describe('TRA-1 · les travaux se lisent par famille et s’enchaînent', () => {
  test.beforeEach(({ page }) => sansContenu(page));

  test('TRA-1 · douze projets en quatre familles, dans l’ordre des réalisations', async ({
    page,
  }) => {
    await page.goto('/projets');
    await exigerLaLectureClaire(page);

    for (const { titre, slugs } of FAMILLES) {
      const famille = enLecture(page)
        .locator('section')
        .filter({ has: page.getByRole('heading', { level: 2, name: titre, exact: true }) });
      expect(
        await famille
          .locator('a[href*="/projets/"]')
          .evaluateAll((liens) =>
            liens.map((lien) => lien.getAttribute('href')?.split('/').at(-1)),
          ),
      ).toEqual(slugs);
    }
    await expect(enLecture(page).locator('a[href*="/projets/"]')).toHaveCount(12);
  });

  test('TRA-1 · la méthode en quatre étapes, puis le contact', async ({ page }) => {
    await page.goto('/projets');
    const methode = enLecture(page).locator('app-asili-method');
    await expect(methode).toHaveCount(1);

    expect(await textesDe(methode.locator('h3'))).toEqual([
      'Comprendre',
      'Déployer',
      'Éprouver',
      'Faire durer',
    ]);
    await expect(
      enLecture(page).locator('app-asili-method ~ * a[href$="/contact"]').first(),
    ).toBeVisible();
  });

  for (const [rang, slug] of SLUGS_DES_REALISATIONS.entries()) {
    const suivant = SLUGS_DES_REALISATIONS[(rang + 1) % SLUGS_DES_REALISATIONS.length];
    test(`TRA-1 · la fiche ${slug} mène à ${suivant}`, async ({ page }) => {
      await page.goto(`/projets/${slug}`);
      await exigerLaLectureClaire(page);

      await expect(enLecture(page).getByRole('link', { name: /^Projet suivant/ })).toHaveAttribute(
        'href',
        new RegExp(`/projets/${suivant}$`),
      );
    });
  }
});
