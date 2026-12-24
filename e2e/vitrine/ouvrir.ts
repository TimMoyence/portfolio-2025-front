import { expect, test, type Page } from '@playwright/test';
import { intercepterApi, servirSansContenu } from '../fixtures';

export const ECRANS_DE_LIGHTHOUSE = [
  { nom: 'mobile Lighthouse', viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75 },
  { nom: 'ordinateur', viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 },
];

export const ORDINATEUR = { width: 1440, height: 900 };
export const TELEPHONE = { width: 390, height: 844 };

export const sansContenu = (page: Page): Promise<void> =>
  intercepterApi(page, (route) => servirSansContenu(route));

export function sansAnimationNiContenu(): void {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
  });
}

export const attendreAngular = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => document.querySelector('app-root[ng-version]') !== null);
};

export async function ouvrirLeTiroir(page: Page): Promise<void> {
  await attendreAngular(page);
  await expect(page.locator('button.asili-burger')).toBeVisible();
  await page.locator('button.asili-burger').click();
  await expect(page.locator('.asili-drawer')).toBeVisible();
}

export async function ouvrirLeTiroirDeplie(page: Page): Promise<void> {
  await ouvrirLeTiroir(page);
  await page.locator('.asili-drawer .asili-nav__trigger').click();
  await expect(page.locator('.asili-drawer__sublist')).toBeVisible();
}

export async function ouvrirLaFormation(page: Page, slug: string): Promise<void> {
  await sansContenu(page);
  await page.goto(`/formations/${slug}`);
  await expect(page.locator('article.formation')).toBeVisible();
}

export function erreursDe(page: Page): readonly string[] {
  const erreurs: string[] = [];
  page.on('pageerror', ({ message }) => erreurs.push(message));
  page.on('console', (message) => {
    if (message.type() === 'error') erreurs.push(message.text());
  });
  return erreurs;
}

export async function ouvrir(page: Page, chemin: string): Promise<void> {
  await page.goto(chemin);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

export async function ouvrirALaTaille(
  page: Page,
  chemin: string,
  taille: { width: number; height: number },
): Promise<void> {
  await page.setViewportSize(taille);
  await ouvrir(page, chemin);
  await attendreAngular(page);
  await page.evaluate(() => document.fonts.ready);
}

export const debordement = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

export const pixelALEcran = async (
  page: Page,
  { x, y }: { x: number; y: number },
): Promise<number[]> => {
  const capture = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(
    async (source) => {
      const vignette = new Image();
      vignette.src = source;
      await vignette.decode();
      const toile = document.createElement('canvas');
      toile.width = 1;
      toile.height = 1;
      const contexte = toile.getContext('2d');
      contexte?.drawImage(vignette, 0, 0);
      return [...(contexte?.getImageData(0, 0, 1, 1).data.slice(0, 3) ?? [])];
    },
    `data:image/png;base64,${capture.toString('base64')}`,
  );
};
