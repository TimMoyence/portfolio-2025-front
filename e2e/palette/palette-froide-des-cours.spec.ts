import { expect, test } from '@playwright/test';
import { rapportDeContraste } from '../../src/testing/rendu/contraste';
import { ecranB2, ouvrirEcranEtudiantB2 } from '../fixtures';
import { COURS, ouvrirLeLivret, type Vue } from '../impression/livret-imprime';
import { installerLePupitre, ouvrirLePupitre, SESSION, SLUG } from './pupitre';
import { exigerLeBlancFroid, teintesDeLaPage } from './blanc-froid';
import { NUIT } from './nuit';

const AMBRE = 'rgb(253, 240, 204)';
const OR = 'rgb(138, 95, 20)';
const VUES: readonly Vue[] = ['sujet', 'corrige'];

const GRILLE = {
  title: 'Trois contrôles avant de conclure',
  items: [{ title: 'La source', description: 'Qui a produit le chiffre, et quand ?' }],
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('PAL-2 · un cours est sur blanc froid, sans beige ni brun chaud', () => {
  for (const cours of COURS) {
    for (const vue of VUES) {
      test(`PAL-2 · ${cours}, livret ${vue} : aucune teinte chaude sur aucune slide`, async ({
        page,
      }) => {
        await ouvrirLeLivret(page, cours, vue);

        expect(await teintesDeLaPage(page)).toEqual([]);
      });
    }
  }

  test('PAL-2 · l entrée de séance : titre sur la nuit, champs en blanc froid', async ({
    page,
  }) => {
    await page.goto('/cours/rejoindre');
    const tete = page.locator('.student-entry__intro');
    await expect(tete).toBeVisible();

    await expect(tete).toHaveCSS('background-color', NUIT);
    await exigerLeBlancFroid(page);
  });

  test('PAL-2 · l écran d élève du B2', async ({ page }) => {
    await ouvrirEcranEtudiantB2(page, [ecranB2(1, 'grid', GRILLE)], 1);
    await expect(page.locator('.slide-grid__card').first()).toBeVisible();

    await exigerLeBlancFroid(page);
  });

  test('PAL-2 · une réponse à revoir est en or sur ambre franc', async ({ page }) => {
    await ouvrirLeLivret(page, 'b2-02', 'sujet');
    const etat = await page
      .locator('.fp-root')
      .first()
      .evaluate((racine) => {
        const sonde = document.createElement('span');
        sonde.style.cssText = 'color: var(--fp-a-revoir); background: var(--fp-a-revoir-fond)';
        racine.append(sonde);
        const { color, backgroundColor } = getComputedStyle(sonde);
        return { color, backgroundColor };
      });

    expect(etat).toEqual({ color: OR, backgroundColor: AMBRE });
    expect(rapportDeContraste(OR, AMBRE)).toBeGreaterThanOrEqual(4.5);
  });

  test('PAL-2 · au pupitre, la question sous le seuil est sur le même ambre', async ({ page }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);
    const question = page.locator('[data-testid="presentateur-question"]').first();
    await expect(question).toHaveAttribute('data-etat', 'sous-le-seuil');

    await expect(question).toHaveCSS('background-color', AMBRE);
    expect(await teintesDeLaPage(page)).toEqual([]);
  });

  test('PAL-2 · la scène projetée et la synthèse', async ({ page }) => {
    await installerLePupitre(page);
    await page.goto(`/cours/presenter/${SLUG}/scene/${SESSION}`);
    await expect(page.getByTestId('scene-canvas')).toBeVisible();
    expect(await teintesDeLaPage(page)).toEqual([]);

    await page.goto(`/cours/seance/${SESSION}/synthese`);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    await exigerLeBlancFroid(page);
  });
});
