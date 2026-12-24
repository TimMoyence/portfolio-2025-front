import { expect, test } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrir, sansAnimationNiContenu } from '../../ouvrir';

sansAnimationNiContenu();

test.describe('PRE-1 · AtlanticBike est en ligne, partout où il se montre', () => {
  for (const chemin of ['/projets', '/offer', '/projets/atlanticbike']) {
    test(`PRE-1 · ${chemin} : « En ligne », jamais « Mise en ligne en cours »`, async ({
      page,
    }) => {
      await ouvrir(page, chemin);
      const zone =
        chemin === '/projets/atlanticbike'
          ? page.locator('article.fiche')
          : page.locator('.proj', { hasText: 'AtlanticBike' });

      await expect(zone.getByText('En ligne', { exact: true })).toHaveCount(1);
      await expect(zone).not.toContainText(/mise en ligne/i);
    });
  }

  test('PRE-1 · en anglais : « Live » et le nouveau récit', async ({ page }) => {
    exigerLaPorteSsr({ anglaise: true });
    await ouvrir(page, `${baseAnglaise}/en/projets/atlanticbike`);
    const fiche = page.locator('article.fiche');

    await expect(fiche.getByText('Live', { exact: true })).toHaveCount(1);
    await expect(fiche).toContainText('The new site is live');
    await expect(fiche).not.toContainText(/in progress|rolled out/i);
    await expect(fiche.getByRole('link', { name: 'Visit the live site' })).toHaveAttribute(
      'href',
      'https://www.atlanticbike.fr',
    );
  });
});
