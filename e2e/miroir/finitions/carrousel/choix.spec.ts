import { expect, test } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { baseAnglaise } from '../../../porte-ssr';
import { attendreAngular, ORDINATEUR, sansContenu } from '../../../vitrine/ouvrir';
import { adresses, amenerMusaiumAuMilieu, liens, ouvrirLaRonde, ronde, slugAuMilieu } from './file';

const fileDepuis = (slug: string): readonly string[] => {
  const debut = SLUGS_DES_REALISATIONS.indexOf(slug) - 1;
  return SLUGS_DES_REALISATIONS.map((_, rang) =>
    SLUGS_DES_REALISATIONS.at((debut + rang) % SLUGS_DES_REALISATIONS.length),
  ).map((voisin) => `/projets/${voisin}`);
};

test.use({ viewport: ORDINATEUR });

for (const { slug, suivant, titre } of [
  { slug: 'atlanticbike', suivant: 'maria-naumenko', titre: 'Maria Naumenko' },
  { slug: 'fourmizzz-suite', suivant: 'atlanticbike', titre: 'AtlanticBike' },
]) {
  test(`CAR-1 · ${slug} : douze projets, le suivant au milieu`, async ({ page }) => {
    await ouvrirLaRonde(page, slug);

    expect(await adresses(page)).toEqual(fileDepuis(slug));
    await expect.poll(() => slugAuMilieu(page)).toBe(suivant);
    await expect(
      ronde(page).getByRole('link', { name: `Projet suivant, ${titre}`, exact: true }),
    ).toHaveAttribute('href', `/projets/${suivant}`);
    await expect(ronde(page).locator('[aria-current="page"]')).toHaveAttribute(
      'href',
      `/projets/${slug}`,
    );
  });
}

test('CAR-1 · déplacer la file ne déplace pas « Projet suivant »', async ({ page }) => {
  await amenerMusaiumAuMilieu(page);

  const annonces = ronde(page).getByRole('link', { name: /^Projet suivant/ });
  await expect(annonces).toHaveCount(1);
  await expect(annonces).toHaveAttribute('href', '/projets/maria-naumenko');
});

test('CAR-1 · la file se lit en anglais', async ({ page }) => {
  expect(baseAnglaise, 'le rendu anglais doit être fourni').not.toBe('');
  await sansContenu(page);
  await page.goto(`${baseAnglaise}/en/projets/atlanticbike`);
  await attendreAngular(page);

  expect(await adresses(page)).toEqual(fileDepuis('atlanticbike').map((lien) => `/en${lien}`));
  await expect(
    liens(page).and(page.getByRole('link', { name: 'Next project, Maria Naumenko', exact: true })),
  ).toHaveCount(1);
  await expect(ronde(page).getByRole('button', { name: 'Project after' })).toHaveCount(1);
});
