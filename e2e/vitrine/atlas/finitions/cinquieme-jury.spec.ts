import { expect, test } from '@playwright/test';
import {
  ORDINATEUR,
  TELEPHONE,
  debordement,
  ouvrir,
  ouvrirALaTaille,
  pixelALEcran,
  sansAnimationNiContenu,
} from '../../ouvrir';
import { TOILE_DE_FOND, cadresDesTextes, eclatMaximal, semer } from '../../mouvement/toile';
import { atlas, choix, ouvrirLeCiel } from '../accueil/atlas';

sansAnimationNiContenu();

test('CJ-1 · la vue en liste est une seule colonne : le nom à gauche, le métier à droite', async ({
  page,
}) => {
  await page.setViewportSize(ORDINATEUR);
  await ouvrirLeCiel(page);
  await choix(page).getByRole('button', { name: 'Liste' }).click();
  const lignes = await atlas(page)
    .locator('.atlas__projet')
    .evaluateAll((projets) =>
      projets.map((projet) => {
        const { left, height } = projet.getBoundingClientRect();
        const nom = projet.querySelector('.atlas__nom')!.getBoundingClientRect();
        const metier = projet.querySelector('.atlas__metier')!.getBoundingClientRect();
        return { left, height, ecart: metier.left - nom.right };
      }),
    );

  expect(lignes).toHaveLength(13);
  expect(new Set(lignes.map(({ left }) => Math.round(left))).size).toBe(1);
  expect(Math.max(...lignes.map(({ height }) => height))).toBeLessThanOrEqual(64);
  expect(Math.min(...lignes.map(({ ecart }) => ecart))).toBeGreaterThan(0);
});

test.describe('CJ-2 · au doigt, chaque nom se rattache à sa constellation', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: TELEPHONE });

  test('CJ-2 · 32 px au moins entre un métier et la constellation du dessous', async ({ page }) => {
    await ouvrirLeCiel(page);
    const ecarts = await atlas(page)
      .locator('.atlas__projet:not(.atlas__projet--couche)')
      .evaluateAll((projets) => {
        const cadres = projets.map((projet) => ({
          ...projet.getBoundingClientRect().toJSON(),
          tete: projet.querySelector('.atlas__traits')!.getBoundingClientRect().top,
          pied: projet.querySelector('.atlas__metier')!.getBoundingClientRect().bottom,
        }));
        return cadres.flatMap((dessus) =>
          cadres
            .filter(
              (dessous) =>
                dessous.tete > dessus.tete + 40 &&
                dessous.left < dessus.right - 8 &&
                dessus.left < dessous.right - 8,
            )
            .map((dessous) => dessous.tete - dessus.pied),
        );
      });

    expect(ecarts.length).toBeGreaterThan(5);
    expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(32);
  });
});

test('CJ-3 · la Petite Ourse du contact est sous les yeux pendant la saisie', async ({ page }) => {
  for (const taille of [ORDINATEUR, TELEPHONE]) {
    await ouvrirALaTaille(page, '/contact', taille);
    for (const champ of ['#besoin', '#email', '#message']) {
      await page.locator(champ).focus();
      await expect(page.locator('app-etoile-par-reponse svg')).toBeInViewport({ ratio: 1 });
    }
    expect(await debordement(page)).toBeLessThanOrEqual(0);
  }
});

test('CJ-3 · au clavier, un champ caché sous la bande en ressort dès qu il est atteint', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/contact', TELEPHONE);
  await page.locator('#message').evaluate((message: HTMLElement) => {
    message.focus({ preventScroll: true });
    const precedent = document.querySelector('#phone')!.getBoundingClientRect();
    scrollBy({ top: precedent.top - 80, behavior: 'instant' });
  });
  const recouvrement = () =>
    page.evaluate(
      () =>
        document.querySelector('app-etoile-par-reponse svg')!.getBoundingClientRect().bottom -
        document.querySelector('#phone')!.getBoundingClientRect().top,
    );
  expect(await recouvrement()).toBeGreaterThan(0);
  await page.keyboard.press('Shift+Tab');

  await expect(page.locator('#phone')).toBeFocused();
  await expect.poll(recouvrement).toBeLessThanOrEqual(0);
});

test.describe('CJ-4 · les fiches montrent une mesure datée', () => {
  for (const [slug, performance, accessibilite] of [
    ['atlanticbike', '95', '100'],
    ['maria-naumenko', '95', '96'],
  ]) {
    test(`CJ-4 · ${slug} : la note, sa date et sa méthode`, async ({ page }) => {
      await ouvrir(page, `/projets/${slug}`);
      const mesures = page.locator('.fiche-mesures');

      await expect(mesures.locator('dd')).toHaveText([performance, accessibilite]);
      await expect(mesures).toContainText('26 décembre 2026');
      await expect(mesures).toContainText('Lighthouse');
    });
  }

  test('CJ-4 · un projet sans mesure publique n en affiche aucune', async ({ page }) => {
    await ouvrir(page, '/projets/gestion-de-chais');

    await expect(page.locator('.fiche-partie')).toHaveCount(3);
    await expect(page.locator('.fiche-mesures')).toHaveCount(0);
  });
});

test('CJ-5 · la fiche des chais montre son visuel en grand', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets/gestion-de-chais', ORDINATEUR);

  const visuel = page.locator('.vues img');
  await expect(visuel).toHaveCount(1);

  expect((await visuel.boundingBox())!.width).toBeGreaterThan(1000);
});

test('CJ-6 · l accroche de l accueil ne s arrête pas aux artisans', async ({ page }) => {
  await ouvrir(page, '/');

  await expect(page.locator('.hero .lead')).toContainText('cabinets');
  await expect(page.locator('.hero .lead')).toContainText('formateurs');
});

test('CJ-7 · sous les textes, les étoiles du fond s éteignent presque', async ({ page }) => {
  await semer(page, 42);
  await ouvrirALaTaille(page, '/offer', ORDINATEUR);
  const eclats: number[] = [];
  for (const top of [1000, 1700, 2400, 3100]) {
    await page.evaluate(async (haut) => {
      scrollTo({ top: haut, behavior: 'instant' });
      for (let image = 0; image < 3; image++) await new Promise(requestAnimationFrame);
    }, top);
    for (const cadre of await cadresDesTextes(page, 'main')) {
      eclats.push(await eclatMaximal(page, TOILE_DE_FOND, cadre));
    }
  }

  expect(eclats.length).toBeGreaterThan(20);
  expect(Math.max(...eclats)).toBeGreaterThan(0);
  expect(Math.max(...eclats)).toBeLessThan(26);
});

test('CJ-8 · une voie lactée traverse le ciel de l accueil en diagonale', async ({ page }) => {
  await page.setViewportSize(ORDINATEUR);
  await ouvrirLeCiel(page);
  await page.addStyleTag({
    content:
      'nav.asili-nav, app-atlas, app-couche-de-nuit, .hero-inner, app-bouton-du-son, .cookie-banner { visibility: hidden !important; }',
  });
  const crete = async (y: number): Promise<{ x: number; relief: number }> => {
    const bleus: { x: number; bleu: number }[] = [];
    for (let x = 500; x < 1440; x += 40) {
      bleus.push({ x, bleu: (await pixelALEcran(page, { x, y }))[2] });
    }
    const tries = [...bleus].sort((un, autre) => autre.bleu - un.bleu);
    return { x: tries[0].x, relief: tries[0].bleu - tries.at(-1)!.bleu };
  };
  const haute = await crete(200);
  const basse = await crete(600);

  expect(Math.min(haute.relief, basse.relief)).toBeGreaterThan(12);
  expect(haute.x - basse.x).toBeGreaterThan(120);
});
