import { expect, type Locator, type Page } from '@playwright/test';
import { sansContenu } from '../../vitrine/ouvrir';

interface TemoinDeLaScene {
  dessins: number;
  positions: string[];
  contextes: WebGL2RenderingContext[];
}

declare global {
  interface Window {
    temoinDeLaScene: TemoinDeLaScene;
  }
}

export const SCENE_PRETE = 'app-lieu[data-scene="prete"]';

export const contientLaTroisD = (corps: string): boolean => corps.includes('WebGLRenderer');

export async function observerLaScene(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const NOM_DE_LA_CARTE = 0x9246;
    const temoin: Window['temoinDeLaScene'] = { dessins: 0, positions: [], contextes: [] };
    window.temoinDeLaScene = temoin;
    const gl = WebGL2RenderingContext.prototype;

    const lire = gl.getParameter;
    gl.getParameter = function (this: WebGL2RenderingContext, cle: number) {
      return cle === NOM_DE_LA_CARTE ? 'Carte graphique du visiteur' : lire.call(this, cle);
    };

    const noms = new WeakMap<WebGLUniformLocation, string>();
    const situer = gl.getUniformLocation;
    gl.getUniformLocation = function (this: WebGL2RenderingContext, programme, nom) {
      const place = situer.call(this, programme, nom);
      if (place) noms.set(place, nom);
      return place;
    };
    const poser = gl.uniform3f;
    gl.uniform3f = function (this: WebGL2RenderingContext, place, x, y, z) {
      if (place && noms.get(place) === 'cameraPosition') {
        const position = `${x.toFixed(2)} ${z.toFixed(2)}`;
        if (!temoin.positions.includes(position)) temoin.positions.push(position);
      }
      poser.call(this, place, x, y, z);
    };

    const dessiner = gl.drawElements;
    gl.drawElements = function (this: WebGL2RenderingContext, ...parametres) {
      temoin.dessins += 1;
      if (!temoin.contextes.includes(this)) temoin.contextes.push(this);
      dessiner.apply(this, parametres);
    };
  });
}

export async function economiserLesDonnees(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
}

export const dessins = (page: Page): Promise<number> =>
  page.evaluate(() => window.temoinDeLaScene.dessins);

export const positions = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.temoinDeLaScene.positions);

export const perdreLeContexte = (page: Page): Promise<void> =>
  page.evaluate(() => {
    for (const contexte of window.temoinDeLaScene.contextes) {
      contexte.getExtension('WEBGL_lose_context')?.loseContext();
    }
  });

export async function laisserPasser(page: Page, millisecondes: number): Promise<void> {
  const fin = await page.evaluate((duree) => performance.now() + duree, millisecondes);
  await page.waitForFunction((instant) => performance.now() > instant, fin);
}

export async function attendreLaScene(page: Page): Promise<void> {
  await expect(page.locator(SCENE_PRETE)).toBeAttached({ timeout: 30_000 });
  await expect.poll(() => dessins(page)).toBeGreaterThan(0);
}

export async function attendreUnNouveauDessin(page: Page): Promise<void> {
  const avant = await dessins(page);
  await expect.poll(() => dessins(page), { timeout: 20_000 }).toBeGreaterThan(avant);
}

export function modulesDeLaTroisD(page: Page): () => Promise<readonly string[]> {
  const lectures: Promise<string | null>[] = [];
  page.on('response', (reponse) => {
    if (reponse.request().resourceType() !== 'script') return;
    lectures.push(
      reponse.text().then(
        (corps) => (contientLaTroisD(corps) ? reponse.url() : null),
        () => null,
      ),
    );
  });
  return async () => (await Promise.all(lectures)).filter((adresse) => adresse !== null);
}

export async function exigerSansTroisD(
  page: Page,
  modules: () => Promise<readonly string[]>,
): Promise<void> {
  await laisserPasser(page, 2500);

  expect(await modules()).toEqual([]);
}

export async function verifierLaLecture(cible: Locator): Promise<void> {
  await cible.scrollIntoViewIfNeeded();
  await expect(cible).toBeVisible();
  await expect
    .poll(() =>
      cible.evaluate((element) => {
        let opacite = 1;
        for (let e: Element | null = element; e; e = e.parentElement) {
          opacite *= Number(getComputedStyle(e).opacity);
        }
        return opacite;
      }),
    )
    .toBe(1);
}

export async function ouvrirSurLaScene(page: Page, chemin: string): Promise<void> {
  await sansContenu(page);
  await observerLaScene(page);
  await page.goto(chemin);
  await attendreLaScene(page);
}
