import { expect, type Locator, type Page } from '@playwright/test';
import { attendreAngular, ORDINATEUR, sansContenu } from '../../../vitrine/ouvrir';
import { ouvrirSurLaScene } from '../../lieu/scene';

export const ronde = (page: Page): Locator =>
  page.getByRole('region', { name: /^(Les projets|The projects)$/ });

export const liens = (page: Page): Locator => ronde(page).getByRole('listitem').getByRole('link');

export const avant = (page: Page): Locator =>
  ronde(page).getByRole('button', { name: 'Projet d’avant' });

export const apres = (page: Page): Locator =>
  ronde(page).getByRole('button', { name: 'Projet d’après' });

export const adresses = (page: Page): Promise<readonly string[]> =>
  liens(page).evaluateAll((tous) =>
    tous.map((lien) => new URL((lien as HTMLAnchorElement).href).pathname),
  );

export const slugAuMilieu = (page: Page): Promise<string> =>
  liens(page).evaluateAll((tous) => {
    const ecart = (lien: Element): number => {
      const { left, right } = lien.getBoundingClientRect();
      return Math.abs((left + right) / 2 - innerWidth / 2);
    };
    const [milieu] = [...tous].sort((a, b) => ecart(a) - ecart(b));
    return ecart(milieu) < 4 ? (milieu as HTMLAnchorElement).pathname.split('/').at(-1)! : 'aucun';
  });

export async function amenerMusaiumAuMilieu(page: Page): Promise<void> {
  await ouvrirLaRonde(page, 'atlanticbike');
  await apres(page).click();
  await expect.poll(() => slugAuMilieu(page)).toBe('musaium');
}

export async function allerALaRonde(page: Page): Promise<void> {
  await expect(ronde(page)).toHaveCount(1);
  await ronde(page).evaluate((section) =>
    section.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  await expect(apres(page)).toBeVisible();
}

export async function ouvrirLaRonde(page: Page, slug: string): Promise<void> {
  await sansContenu(page);
  await page.goto(`/projets/${slug}`);
  await attendreAngular(page);
  await allerALaRonde(page);
}

export async function ouvrirLaRondeEnScene(page: Page, viewport = ORDINATEUR): Promise<void> {
  await page.setViewportSize(viewport);
  await ouvrirSurLaScene(page, '/projets/atlanticbike');
  await allerALaRonde(page);
}
