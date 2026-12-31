import { expect, test } from '@playwright/test';
import {
  B2_SLUG,
  intercepterApi,
  ouvrirEcranEtudiantB2,
  remplirLaJonction,
  servirRefus,
} from '../../fixtures';
import { instantaneDe } from '../../impression/livret-imprime';
import { NUIT } from '../../palette/nuit';
import { auxDeuxTailles } from '../formations/deux-tailles';
import { exigerLaSeanceClaire } from './seance-claire';

const BRIQUES = ['fp-vote', 'fp-worked', 'fp-sheet', 'fp-cardsort', 'fp-pro', 'fp-challenge'];

const ecranDe = (type: string): object => {
  const ecran = instantaneDe('b2-01').sujet.ecrans.find((candidat) => candidat.type === type);
  if (ecran === undefined) throw new Error(`b2-01 ne sert pas de ${type}`);
  return ecran;
};

auxDeuxTailles('SEA-1 · le poste élève', () => {
  test('SEA-1 · sans compte, le cours mène à l’entrée : titre sur la nuit, champs sur papier, trois chiffres refusés', async ({
    page,
  }) => {
    const jonctions: string[] = [];
    await intercepterApi(page, async (route, chemin) => {
      if (chemin.endsWith('/join')) jonctions.push(chemin);
      await servirRefus(route, 401, { status: 401, code: 'REFRESH_ABSENT' });
    });
    await page.goto(`/formations/${B2_SLUG}`);
    await expect(page).toHaveURL(`/cours/rejoindre?cours=${B2_SLUG}`);
    await expect(page.getByLabel('Code de la séance')).toBeVisible();

    await exigerLaSeanceClaire(page);
    await expect(page.locator('.tete-de-nuit').filter({ has: page.locator('h1') })).toHaveCSS(
      'background-color',
      NUIT,
    );

    await remplirLaJonction(page, '482');
    await expect(page.getByTestId('etudiant-echec')).toHaveAttribute('data-motif', 'code-invalide');
    await expect(page.getByTestId('etudiant-seance')).toHaveCount(0);
    expect(jonctions).toEqual([]);
  });

  for (const type of BRIQUES) {
    test(`SEA-1 · ${type} se lit à l’encre sur papier`, async ({ page }) => {
      await ouvrirEcranEtudiantB2(page, [ecranDe(type)], 0);
      await expect(page.getByTestId('cours-contenu')).toBeVisible();
      await expect(page.locator(`${type} .fp-root`).first()).toBeVisible();

      await exigerLaSeanceClaire(page);
    });
  }

  test('SEA-1 · hors ligne, la réponse choisie est gardée et le poste le dit', async ({ page }) => {
    await ouvrirEcranEtudiantB2(page, [ecranDe('fp-vote')], 0);
    const option = page.locator('fp-vote [data-testid="option"]').first();
    await expect(option).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await option.click();

    await expect(page.getByTestId('etudiant-hors-ligne')).toHaveText(
      'Hors ligne : réponse gardée.',
    );
    await exigerLaSeanceClaire(page);
  });
});
