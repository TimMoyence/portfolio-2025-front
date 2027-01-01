import { expect, test } from '@playwright/test';
import seo from '../../../src/assets/seo/seo-metadata.json';
import { OFFRE_DE_SITE } from '../../../src/app/shared/offre/prix-et-delai';
import { sansContenu } from '../../vitrine/ouvrir';
import { enLecture, exigerLaLectureClaire, lisible, montantsDe, textesDe } from './lecture';

const FORMULES = [
  { titre: 'Site vitrine', prix: 'à partir de 1 500 € HT', besoin: 'creer' },
  { titre: 'Site + réservation', prix: 'Sur devis', besoin: 'creer' },
  { titre: 'App mobile', prix: 'Sur devis', besoin: 'app-mobile' },
];

const publiees = (): readonly string[] => {
  const { jsonLd } = seo.pages.find(({ path }) => path === '/offer')!.locales.fr as unknown as {
    jsonLd: { hasOfferCatalog: { itemListElement: { name: string }[] } };
  };
  return jsonLd.hasOfferCatalog.itemListElement.map(({ name }) => name);
};

test.describe('OFF-1 · Créer un site garde formules, méthode, inclus et questions', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await page.goto('/offer');
    await exigerLaLectureClaire(page);
  });

  test('OFF-1 · trois formules, leur prix et leur lien de contact', async ({ page }) => {
    const formules = enLecture(page).getByTestId('formule');
    await expect(formules).toHaveCount(FORMULES.length);

    for (const [rang, { titre, prix, besoin }] of FORMULES.entries()) {
      const formule = formules.nth(rang);
      await expect(formule.getByRole('heading')).toHaveText(titre);
      expect(lisible(await formule.innerText())).toContain(prix);
      await expect(formule.getByRole('link')).toHaveAttribute(
        'href',
        new RegExp(`/contact\\?besoin=${besoin}$`),
      );
    }
  });

  test('OFF-1 · le seul montant de la page est celui de l’offre', async ({ page }) => {
    expect(await montantsDe(page.locator('main'))).toEqual([OFFRE_DE_SITE.prixPlancherHt]);
  });

  test('OFF-1 · chaque formule publiée aux moteurs se lit sur la page', async ({ page }) => {
    expect(await textesDe(enLecture(page).getByTestId('formule').getByRole('heading'))).toEqual(
      publiees(),
    );
  });

  test('OFF-1 · cinq phases, quatre inclus, cinq questions, puis le diagnostic', async ({
    page,
  }) => {
    expect(await textesDe(enLecture(page).locator('app-asili-method h3'))).toEqual([
      'Cadrer',
      'Écrire',
      'Construire',
      'Lancer',
      'Élan',
    ]);
    expect(
      await textesDe(enLecture(page).getByTestId('inclus').getByRole('heading', { level: 3 })),
    ).toEqual([
      'Une démo dès la semaine 1',
      'Un carnet de décisions',
      'Un rapport de vérification',
      'Un bilan à 30 jours',
    ]);
    await expect(enLecture(page).locator('app-asili-faq details')).toHaveCount(5);
    await expect(
      enLecture(page).locator('app-socle-et-elan ~ * a[href$="/growth-audit"]').first(),
    ).toBeVisible();
  });
});
