import { expect, test } from '@playwright/test';
import { sansContenu } from '../../vitrine/ouvrir';
import { enLecture, exigerLaLectureClaire, lisible, textesDe } from './lecture';

test.describe('TIM-1 · la page Tim garde tout ce qu’elle dit', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
    await page.goto('/presentation');
    await exigerLaLectureClaire(page);
  });

  test('TIM-1 · portrait, repères et terrains', async ({ page }) => {
    await expect(enLecture(page).locator('app-portrait img')).toBeVisible();
    expect(await textesDe(enLecture(page).getByTestId('reperes').locator('dt'))).toEqual([
      'Basé à',
      'Métier',
      'Méthode',
      'Aussi',
      'Disponibilité',
    ]);
    expect(await textesDe(enLecture(page).locator('.skill h3'))).toEqual([
      'Sites et applications',
      'IA utile & mesurée',
      'Conseil & stratégie',
    ]);
  });

  test('TIM-1 · quatre étapes avec l’IA et la règle d’or', async ({ page }) => {
    expect(await textesDe(enLecture(page).locator('.ai-t'))).toEqual([
      'Chacun sa tâche',
      'Une seconde lecture',
      'La chasse à l’erreur',
      'L’essai d’abord',
    ]);
    expect(lisible(await enLecture(page).locator('blockquote').innerText())).toContain(
      'L’IA génère du contenu. Un expert génère des résultats.',
    );
  });

  test('TIM-1 · onze jalons de 2012 à 2026, quatre questions', async ({ page }) => {
    expect(await textesDe(enLecture(page).locator('.tl-year'))).toEqual([
      '2012–17',
      '2015–20',
      '2017–23',
      '2023',
      '2024',
      '2024–25',
      '2024–26',
      '2025',
      '2023 →',
      '2025',
      '2026 →',
    ]);
    await expect(enLecture(page).locator('app-asili-faq details')).toHaveCount(4);
  });

  test('TIM-1 · la page mène à l’offre, au contact et aux travaux', async ({ page }) => {
    for (const chemin of ['/offer', '/contact', '/projets']) {
      await expect(enLecture(page).locator(`a[href$="${chemin}"]`).first()).toBeVisible();
    }
  });
});
