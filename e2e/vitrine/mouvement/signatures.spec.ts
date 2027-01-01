import { expect, test, type Page } from '@playwright/test';
import { ouvrir, sansAnimationNiContenu, sansContenu } from '../ouvrir';

const PAGES_A_HEROS = ['/', '/offer', '/projets', '/presentation', '/articles', '/contact'];

interface EtatDuTitre {
  readonly texte: string;
  readonly animations: number;
  readonly ecarts: readonly string[];
}

const relever = (page: Page): Promise<EtatDuTitre> =>
  page.evaluate(() => {
    const titre = document.querySelector('h1') as HTMLElement;
    const ecarts: string[] = [];
    let opacite = 1;
    for (let e: Element | null = titre; e !== null; e = e.parentElement) {
      opacite *= Number(getComputedStyle(e).opacity);
    }
    if (opacite < 1) ecarts.push(`opacité ${opacite}`);
    const boite = titre.getBoundingClientRect();
    for (let e = titre.parentElement; e !== null; e = e.parentElement) {
      const style = getComputedStyle(e);
      const rogne =
        style.overflowX !== 'visible' || style.overflowY !== 'visible' || style.clipPath !== 'none';
      if (!rogne || e === document.body || e === document.documentElement) continue;
      const cadre = e.getBoundingClientRect();
      const dedans =
        boite.top >= cadre.top - 0.5 &&
        boite.bottom <= cadre.bottom + 0.5 &&
        boite.left >= cadre.left - 0.5 &&
        boite.right <= cadre.right + 0.5;
      if (!dedans) ecarts.push(`rogné par ${e.className}`);
    }
    if (titre.scrollWidth > titre.clientWidth + 1) ecarts.push('déborde en largeur');
    return {
      texte: (titre.textContent ?? '').trim(),
      animations: titre.getAnimations({ subtree: true }).length,
      ecarts,
    };
  });

const TITRE_IMMOBILE = { animations: 0, ecarts: [], mots: 0, vide: false };

const titreServi = async (page: Page, chemin: string) => {
  await ouvrir(page, chemin);
  const { texte, animations, ecarts } = await relever(page);
  return { animations, ecarts, mots: await page.locator('h1 .mot').count(), vide: texte === '' };
};

const textesAnimesHorsTitre = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    document
      .getAnimations()
      .map((animation) => animation.effect as KeyframeEffect | null)
      .filter((effet) => effet?.pseudoElement === null)
      .map((effet) => effet?.target)
      .filter((cible): cible is Element => cible instanceof Element)
      .filter((cible) => (cible.textContent ?? '').trim() !== '')
      .map((cible) => `${cible.tagName.toLowerCase()}.${cible.className}`.slice(0, 60)),
  );

test.describe('REC-17 · le mouvement ne cache aucun texte', () => {
  test.beforeEach(async ({ page }) => {
    await sansContenu(page);
  });

  for (const chemin of PAGES_A_HEROS) {
    test(`VIT2-06 · ${chemin} : le titre arrive immobile, visible et entier`, async ({ page }) => {
      expect(await titreServi(page, chemin)).toEqual(TITRE_IMMOBILE);
    });
  }

  test('REC-17 · aucun autre texte ne bouge à l entrée de l accueil', async ({ page }) => {
    await ouvrir(page, '/');

    expect(await textesAnimesHorsTitre(page)).toEqual([]);
  });
});

test.describe('REC-17 · sous « réduire les animations », tout est dans son état final', () => {
  sansAnimationNiContenu();

  for (const chemin of ['/', '/offer', '/projets']) {
    test(`VIT2-05 · ${chemin} : aucune animation`, async ({ page }) => {
      await ouvrir(page, chemin);

      expect(
        await page.evaluate(() =>
          document
            .getAnimations()
            .map((animation) => (animation.effect as KeyframeEffect | null)?.target)
            .map((cible) => (cible instanceof Element ? cible.className : '')),
        ),
      ).toEqual([]);
    });
  }
});

test.describe('VIT2-06 · sur un téléphone de 390 px, aucun titre n est rogné', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const chemin of PAGES_A_HEROS) {
    test(`VIT2-06 · ${chemin} en 390 px : le titre est visible et entier`, async ({ page }) => {
      await sansContenu(page);

      expect(await titreServi(page, chemin)).toEqual(TITRE_IMMOBILE);
    });
  }
});

test.describe('VIT2-07 · toute la carte survolée mène à sa page', () => {
  for (const { chemin, carte, texte } of [
    { chemin: '/', carte: 'app-liste-de-projets li', texte: 'h3' },
    { chemin: '/offer', carte: 'app-liste-de-projets li', texte: 'h3' },
    { chemin: '/projets', carte: 'app-liste-de-projets li', texte: '.texte p' },
    { chemin: '/formations', carte: '.formation', texte: 'h3' },
  ]) {
    test(`VIT2-07 · ${chemin} : un clic sur ${carte} ${texte} ouvre sa page`, async ({ page }) => {
      await sansContenu(page);
      await ouvrir(page, chemin);
      const premiere = page.locator(carte).first();
      const destination = await premiere.locator('a').first().getAttribute('href');
      const cible = premiere.locator(texte).first();
      await cible.scrollIntoViewIfNeeded();
      const boite = await cible.boundingBox();
      if (boite === null || destination === null) throw new Error(`${carte} ${texte} absent`);
      await page.mouse.click(boite.x + boite.width / 2, boite.y + boite.height / 2);

      await expect(page).toHaveURL(({ pathname }) => pathname.endsWith(destination));
    });
  }
});

test.describe('REC-16 · sur une tablette tactile, l appui sur une carte navigue', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 820, height: 1180 } });

  test('REC-16 · appui sur une vignette : la fiche s ouvre', async ({ page }) => {
    await sansContenu(page);
    await page.goto('/projets');
    const capture = page.locator('app-liste-de-projets img').first();
    await capture.scrollIntoViewIfNeeded();

    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
    await capture.tap();

    await expect(page).toHaveURL(/\/projets\/[a-z-]+$/);
  });
});
