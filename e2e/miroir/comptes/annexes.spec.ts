import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE, sansContenu } from '../../vitrine/ouvrir';
import { enLecture } from '../vitrine/lecture';
import { exigerLeNouvelHabillage } from './habillage';

const RUBRIQUES = {
  '/terms': [
    'editeur',
    'objet',
    'services',
    'paiement',
    'retractation',
    'propriete',
    'responsabilite',
    'droit',
  ],
  '/privacy': [
    'principe',
    'collecte',
    'usage',
    'base',
    'partage',
    'conservation',
    'droits',
    'contact',
    'cookies',
  ],
} as const;

const ouvrirLaPage = async (page: Page, chemin: keyof typeof RUBRIQUES): Promise<void> => {
  await sansContenu(page);
  await page.goto(chemin);
  await exigerLeNouvelHabillage(page, page.locator(`#${RUBRIQUES[chemin][0]} h2`));
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('ANN-1 · les pages légales et la page introuvable', () => {
  for (const taille of [TELEPHONE, ORDINATEUR]) {
    for (const chemin of ['/terms', '/privacy'] as const) {
      test(`ANN-1 · ${chemin} à ${taille.width} px : chaque rubrique et la date du texte`, async ({
        page,
      }) => {
        await page.setViewportSize(taille);
        await ouvrirLaPage(page, chemin);

        const rubriques = await enLecture(page)
          .locator('section[id]:has(h2)')
          .evaluateAll((sections) => sections.map(({ id }) => id));
        expect(rubriques).toEqual(RUBRIQUES[chemin]);
        await expect(page.locator('main')).toContainText(/mise à jour\s: 31 décembre 2026/);
        await expect(page.locator('main')).not.toContainText(/\bciel\b|Vue des réalisations/i);
      });
    }
  }

  test('ANN-1 · /terms : les licences entières de la scène 3D', async ({ page }) => {
    await ouvrirLaPage(page, '/terms');
    const lien = page.locator('#propriete').getByRole('link', { name: /scène 3D/ });
    const reponse = await page.request.get((await lien.getAttribute('href')) ?? '');
    const licences = await reponse.text();

    expect(reponse.headers()['content-type']).toContain('text/html');
    expect(licences).toContain('Microsoft Rocketbox');
    expect(licences).toContain('Copyright (c) 2020 Microsoft');
    expect(licences).toContain('three.js authors');
    expect(licences.match(/Permission is hereby granted, free of charge/g)).toHaveLength(2);
    expect(licences.match(/THE SOFTWARE IS PROVIDED "AS IS"/g)).toHaveLength(2);
  });

  test('ANN-1 · /privacy#cookies : la rubrique des cookies s’ouvre', async ({ page }) => {
    await sansContenu(page);
    await page.goto('/privacy#cookies');

    await expect(enLecture(page).locator('#cookies h2')).toBeInViewport();
  });

  test('ANN-1 · /adresse-inconnue : l’accueil et les travaux', async ({ page }) => {
    await sansContenu(page);
    await page.goto('/adresse-inconnue');

    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('main a[href="/"]')).toBeVisible();
    await expect(page.locator('main a[href="/projets"]')).toBeVisible();
  });
});
