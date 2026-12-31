import { expect, test, type Page } from '@playwright/test';
import { baseSsr } from '../../porte-ssr';
import { erreursDe, ORDINATEUR, sansContenu } from '../../vitrine/ouvrir';
import {
  attendreLaScene,
  contientLaTroisD,
  modulesDeLaTroisD,
  observerLaScene,
  perdreLeContexte,
  SCENE_PRETE,
  verifierLaLecture,
} from './scene';

async function verifierLAccueil(page: Page): Promise<void> {
  const contenu = page.locator('main');
  await verifierLaLecture(page.getByRole('heading', { level: 1 }));
  await verifierLaLecture(contenu.locator('a[href$="/projets/atlanticbike"]').first());
  await verifierLaLecture(contenu.getByText(/1\s500\s€/).first());
  await verifierLaLecture(contenu.locator('a[href*="/contact"]').last());
}

const verifierLeRepli = async (page: Page): Promise<void> => {
  await expect(page.locator('app-lieu[data-scene="plate"]')).toBeAttached({ timeout: 30_000 });
  await expect(page.locator('canvas:visible')).toHaveCount(0);
  await verifierLAccueil(page);
};

const modulesChargesAuRepli = async (page: Page): Promise<readonly string[]> => {
  const modules = modulesDeLaTroisD(page);
  await page.goto('/');
  await verifierLeRepli(page);
  return modules();
};

test.describe('LIEU-2 · sans la scène, toute la page se lit', () => {
  test.slow();
  test.use({ viewport: ORDINATEUR });

  test.beforeEach(({ page }) => sansContenu(page));

  test('LIEU-2 · navigateur sans WebGL2 : la page se lit, sans erreur', async ({ page }) => {
    await page.addInitScript(() => {
      const ouvrir = HTMLCanvasElement.prototype.getContext as (
        this: HTMLCanvasElement,
        ...parametres: unknown[]
      ) => RenderingContext | null;
      Object.assign(HTMLCanvasElement.prototype, {
        getContext(this: HTMLCanvasElement, nom: string, ...options: unknown[]) {
          return nom === 'webgl2' ? null : ouvrir.call(this, nom, ...options);
        },
      });
    });
    const erreurs = erreursDe(page);
    await page.goto('/');

    await verifierLeRepli(page);
    expect(erreurs).toEqual([]);
  });

  test('LIEU-2 · carte graphique logicielle : la page se lit, sans charger la 3D', async ({
    page,
  }) => {
    expect(await modulesChargesAuRepli(page)).toEqual([]);
  });

  test('LIEU-2 · module 3D en échec : la page se lit', async ({ page }) => {
    await observerLaScene(page);
    let refus = 0;
    await page.route(/\.js(\?|$)/, async (route) => {
      const reponse = await route.fetch();
      if (contientLaTroisD(await reponse.text())) {
        refus += 1;
        await route.abort();
        return;
      }
      await route.fulfill({ response: reponse });
    });
    await page.goto('/');

    await verifierLeRepli(page);
    expect(refus).toBeGreaterThan(0);
  });

  test('LIEU-2 · contexte perdu en route : la page se lit', async ({ page }) => {
    await observerLaScene(page);
    await page.goto('/');
    await attendreLaScene(page);
    await perdreLeContexte(page);

    await expect(page.locator(SCENE_PRETE)).toHaveCount(0);
    await verifierLeRepli(page);
  });

  test('LIEU-2 · économie de données : jamais le module 3D', async ({ page }) => {
    await observerLaScene(page);
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    );

    expect(await modulesChargesAuRepli(page)).toEqual([]);
  });

  test('LIEU-2 · sans JavaScript : les mêmes textes se lisent', async ({ browser }) => {
    expect(baseSsr, 'le rendu serveur doit être fourni').not.toBe('');
    const contexte = await browser.newContext({ javaScriptEnabled: false, viewport: ORDINATEUR });
    const page = await contexte.newPage();
    await page.goto(`${baseSsr}/fr/`);

    await expect(page.locator('app-lieu')).toBeAttached();
    await verifierLAccueil(page);
    await contexte.close();
  });
});
