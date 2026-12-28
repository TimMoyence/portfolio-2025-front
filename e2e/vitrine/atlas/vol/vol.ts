import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { boiteDeLaFiche } from '../../../../src/app/shared/components/atlas/trajectoire';
import { baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { TOILE_DE_FOND, ecranDe, figureDuCiel, opaciteAutour } from '../../mouvement/toile';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';
import { attendreLaVue, atlas, choix } from '../accueil/atlas';

interface Instant {
  readonly vol: string | null;
  readonly fond: string;
  readonly temps: number;
  readonly vignettes: number;
}

export const lienDe = (page: Page, nom: string): Locator =>
  atlas(page).getByRole('link', { name: `${nom},` });

export const titreDeLaFiche = (page: Page, nom: string): Locator =>
  page.getByRole('heading', { level: 1, name: nom, exact: true });

const releverChaqueImage = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const instants: unknown[] = [];
    Object.assign(window, { instants });
    const relever = (): void => {
      if (document.body) {
        instants.push({
          vol: document.documentElement.getAttribute('data-vol'),
          fond: getComputedStyle(document.documentElement).backgroundColor,
          temps: performance.now(),
          vignettes: document
            .getAnimations()
            .filter(({ effect }) =>
              (effect as KeyframeEffect | null)?.pseudoElement?.includes('realisation-'),
            ).length,
        });
      }
      requestAnimationFrame(relever);
    };
    requestAnimationFrame(relever);
  });

export const instants = (page: Page): Promise<readonly Instant[]> =>
  page.evaluate(() => [...(Reflect.get(window, 'instants') as Instant[])]);

export const instantsDeVol = async (page: Page): Promise<readonly Instant[]> =>
  (await instants(page)).filter(({ vol }) => vol !== null);

export async function arriverSurLAccueil(page: Page): Promise<void> {
  exigerLaPorteSsr();
  await sansContenu(page);
  await releverChaqueImage(page);
  await ouvrir(page, `${baseSsr}/fr`);
  await attendreAngular(page);
  await attendreLaVue(page, 'ciel');
  await expect(page.locator('.cookie-banner')).toBeVisible();
}

export async function passerEnListe(page: Page): Promise<void> {
  await choix(page).getByRole('button', { name: 'Liste' }).click();
  await attendreLaVue(page, 'liste');
}

export async function exigerLaFiche(page: Page, slug: string, nom: string): Promise<void> {
  await page.waitForURL(({ pathname }) => pathname.endsWith(`/projets/${slug}`), {
    waitUntil: 'commit',
  });
  await expect(titreDeLaFiche(page, nom)).toBeFocused();
  await expect(page.locator('main')).toHaveCSS('opacity', '1');
}

export async function exigerLaLyreDerriereLaTete(page: Page): Promise<void> {
  const { width, height } = ecranDe(page);
  const { sommets } = figureDuCiel('Lyre', boiteDeLaFiche(width, height, 0));
  await expect
    .poll(async () => {
      const lues: number[] = [];
      for (const { x, y } of sommets) lues.push(await opaciteAutour(page, TOILE_DE_FOND, x, y, 1));
      return Math.min(...lues);
    })
    .toBeGreaterThan(110);
}

export async function choisirMusaium(page: Page): Promise<void> {
  await lienDe(page, 'Musaium').click();
  await exigerLaFiche(page, 'musaium', 'Musaium');
}

export const exigerLAccueil = (page: Page): Promise<void> => expect(page).toHaveURL(/\/fr\/?$/);

export async function attendreEncore(page: Page, millisecondes: number): Promise<void> {
  const fin = await page.evaluate((duree) => performance.now() + duree, millisecondes);
  await page.waitForFunction((instant) => performance.now() > instant, fin);
}

export async function retenirLesScripts(page: Page): Promise<() => Promise<void>> {
  const retenues: Route[] = [];
  const filtre = /\.js(\?|$)/;
  await page.route(filtre, (route) => {
    retenues.push(route);
  });
  return async () => {
    await page.unroute(filtre);
    await Promise.all(retenues.map((route) => route.continue()));
  };
}

export async function echouerAOuvrirMusaium(page: Page): Promise<void> {
  const scripts = /\.js(\?|$)/;
  await page.route(scripts, (route) => route.abort());
  await lienDe(page, 'Musaium').click();
  await expect.poll(async () => (await instantsDeVol(page)).length).toBeGreaterThan(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-vol');
  await page.unroute(scripts);
}
