import { expect, type Locator, type Page } from '@playwright/test';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { baseAnglaise } from '../../../porte-ssr';
import { test } from '../../../taille-du-texte/navigateur-regle';
import {
  ETROIT,
  ORDINATEUR,
  TELEPHONE,
  ouvrirALaTaille,
  pixelALEcran,
  sansAnimationNiContenu,
  sansContenu,
} from '../../ouvrir';
import { JANVIER, JUILLET, atlas, choix, ouvrirLeCiel } from '../accueil/atlas';

const PAYSAGE = { width: 740, height: 360 };
const LUMIERES = [
  ['2027-06-21T03:00:00Z', 'nuit'],
  ['2027-06-21T04:16:00Z', 'aube'],
  ['2027-06-21T05:45:00Z', 'jour'],
  ['2027-06-21T12:00:00Z', 'jour'],
  ['2026-12-21T15:00:00Z', 'jour'],
  ['2026-12-21T16:22:00Z', 'crepuscule'],
  ['2026-12-21T17:15:00Z', 'nuit'],
] as const;
const TEXTE_ATTENUE = 'rgba(255, 255, 255, 0.74)';
const MENTHE = 'rgb(169, 229, 216)';

const partCachee = (page: Page) =>
  page.evaluate(() => {
    const cible = document.activeElement!;
    const bande = document.querySelector('app-etoile-par-reponse svg')!.getBoundingClientRect();
    const barre = document.querySelector('nav.asili-nav')!.getBoundingClientRect().bottom;
    const plafond = bande.top < barre + 40 ? Math.max(barre, bande.bottom) : barre;
    const { top, bottom } = cible.getBoundingClientRect();
    const etiquette = cible.id ? document.querySelector(`label[for="${cible.id}"]`) : null;
    const haut = etiquette ? etiquette.getBoundingClientRect().top : top;
    return {
      nom: cible.id || cible.textContent!.trim(),
      dansLeFormulaire: cible.closest('main form') !== null,
      cache: bottom - haut > innerHeight - plafond ? 0 : Math.max(0, Math.round(plafond - haut)),
    };
  });

const remonterLeFormulaire = async (
  page: Page,
  chemin: string,
  taille: { width: number; height: number },
): Promise<readonly { nom: string; cache: number }[]> => {
  await sansContenu(page);
  await ouvrirALaTaille(page, chemin, taille);
  await page.addStyleTag({ content: '.cookie-banner { display: none !important; }' });
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.locator('footer a').first().focus();
  const vus: { nom: string; cache: number }[] = [];
  for (let pas = 0; pas < 40; pas++) {
    await page.keyboard.press('Shift+Tab');
    await page.evaluate(() => new Promise((suite) => requestAnimationFrame(suite)));
    const { nom, dansLeFormulaire, cache } = await partCachee(page);
    if (dansLeFormulaire) vus.push({ nom, cache });
    else if (vus.length > 0) break;
  }
  return vus;
};

const hauteurDeLaFigure = (projet: Locator): Promise<number> =>
  projet.evaluate((ligne) => parseFloat(getComputedStyle(ligne.querySelector('svg')!).height));

const fondsDuCiel = async (
  page: Page,
  { width, height }: { width: number; height: number },
): Promise<readonly number[][]> => {
  await page.addStyleTag({
    content:
      'nav.asili-nav, app-atlas, .hero-inner, canvas, app-bouton-du-son, .cookie-banner { visibility: hidden !important; }',
  });
  const fonds: number[][] = [];
  const bas = await page
    .locator('.arrivee')
    .evaluate((ciel) => ciel.getBoundingClientRect().bottom + scrollY);
  for (let defile = 0; defile < bas; defile += height / 2) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), defile);
    const y = Math.min(height / 2, bas - defile - 1);
    for (const x of [4, width / 2, width - 4]) fonds.push(await pixelALEcran(page, { x, y }));
  }
  return fonds;
};

const viserAuClavier = (lien: Locator): Promise<void> =>
  lien.evaluate((element: HTMLElement) =>
    element.focus({ preventScroll: true, focusVisible: true } as FocusOptions),
  );

const ouvrirSurUnPortable = async (page: Page): Promise<Locator> => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await ouvrirLeCiel(page);
  return atlas(page).locator('.atlas__apercu');
};

sansAnimationNiContenu();

test.describe('CJ-9 · au clavier, aucun élément du contact ne reste sous la bande', () => {
  for (const [langue, chemin, taille, texte] of [
    ['fr', '/contact', ETROIT, 16],
    ['en', `${baseAnglaise}/en/contact`, ETROIT, 16],
    ['fr', '/contact', TELEPHONE, 16],
    ['fr', '/contact', PAYSAGE, 16],
    ['fr', '/contact', ETROIT, 24],
    ['fr', '/contact', PAYSAGE, 24],
  ] as const) {
    test(`CJ-9 · ${langue}, ${taille.width} × ${taille.height}, texte à ${texte} px : champ, étiquette, lien et bouton dégagés`, async ({
      enTexteDe,
    }) => {
      const vus = await enTexteDe(texte, (page) => remonterLeFormulaire(page, chemin, taille), {
        reducedMotion: 'reduce',
      });

      expect(vus.length).toBeGreaterThan(8);
      expect(vus.filter(({ cache }) => cache > 0)).toEqual([]);
    });
  }
});

test.describe('CJ-10 · en liste, le métier cède la place au nom', () => {
  for (const [langue, chemin] of [
    ['fr', '/'],
    ['en', `${baseAnglaise}/en`],
  ]) {
    test(`CJ-10 · ${langue}, 320 px, texte à 24 px : deux lignes au plus par nom`, async ({
      enTexteDe,
    }) => {
      const lignes = await enTexteDe(24, async (page) => {
        await page.setViewportSize(ETROIT);
        await ouvrirLeCiel(page, { chemin });
        await choix(page).getByRole('button').last().click();
        return atlas(page)
          .locator('.atlas__nom')
          .evaluateAll((noms) =>
            noms.map((nom) =>
              Math.round(
                nom.getBoundingClientRect().height / parseFloat(getComputedStyle(nom).lineHeight),
              ),
            ),
          );
      });

      expect(lignes).toHaveLength(13);
      expect(Math.max(...lignes)).toBeLessThanOrEqual(2);
    });
  }
});

test.describe('CJ-11 · une constellation domine le ciel, selon l heure', () => {
  for (const [instant, dominant] of [
    [JUILLET, 'Musaium'],
    [JANVIER, 'AtlanticBike'],
    ['2027-01-16T01:00:00Z', 'Maria Naumenko'],
  ]) {
    test(`CJ-11 · ${instant} : ${dominant}, bien plus haute, entière au premier écran`, async ({
      page,
    }) => {
      await page.setViewportSize(ORDINATEUR);
      await ouvrirLeCiel(page, { instant });
      const projets = atlas(page).locator('.atlas__projet');
      const plusHaute = projets.filter({ hasText: dominant });
      const hauteurs = await Promise.all((await projets.all()).map(hauteurDeLaFigure));
      hauteurs.sort((une, autre) => autre - une);
      const { y, height } = (await plusHaute.locator('.atlas__nom').boundingBox())!;

      expect(await hauteurDeLaFigure(plusHaute)).toBe(hauteurs[0]);
      expect(hauteurs[0]).toBeGreaterThanOrEqual(360);
      expect(hauteurs[0]).toBeGreaterThan(hauteurs[1] * 1.5);
      expect(y + height).toBeLessThanOrEqual(ORDINATEUR.height);
    });
  }
});

test.describe('CJ-12 · le ciel suit la lumière de Bordeaux', () => {
  for (const [instant, lumiere] of LUMIERES) {
    test(`CJ-12 · ${instant} : ${lumiere}`, async ({ page }) => {
      await ouvrirLeCiel(page, { instant });

      await expect(page.locator('app-atlas')).toHaveAttribute('data-lumiere', lumiere);
    });
  }

  for (const taille of [ORDINATEUR, TELEPHONE]) {
    test(`CJ-12 · ${taille.width} px : bleu à midi, chaud au couchant, sombre la nuit, toujours lisible`, async ({
      page,
    }) => {
      await page.setViewportSize(taille);
      const releves: Record<string, readonly number[][]> = {};
      for (const rang of [0, 1, 3, 5]) {
        const [instant, lumiere] = LUMIERES[rang];
        await ouvrirLeCiel(page, { instant });
        releves[lumiere] = await fondsDuCiel(page, taille);
      }
      const plusBleu = (lumiere: string): number =>
        Math.max(...releves[lumiere].map(([, , bleu]) => bleu));
      const contrastes = Object.values(releves)
        .flat()
        .flatMap((fond) =>
          [TEXTE_ATTENUE, MENTHE].map((encre) =>
            rapportDeContraste(encre, `rgb(${fond.join(', ')})`),
          ),
        );

      expect(plusBleu('jour')).toBeGreaterThan(plusBleu('nuit') + 30);
      expect(
        Math.max(...releves['crepuscule'].map(([rouge, , bleu]) => rouge - bleu)),
      ).toBeGreaterThan(20);
      expect(Math.min(...contrastes)).toBeGreaterThan(4.5);
    });
  }
});

test('CJ-12 · imprimé à midi : ni dégradé ni fond de nuit', async ({ page }) => {
  await ouvrirLeCiel(page, { instant: LUMIERES[3][0] });
  await page.emulateMedia({ media: 'print' });

  expect(
    await page
      .locator('.arrivee')
      .evaluate((ciel) => getComputedStyle(ciel, '::before').backgroundImage),
  ).toBe('none');
});

test.describe('CJ-13 · l aperçu et la phrase d une étoile sont finis', () => {
  test('CJ-13 · l aperçu attend son image, puis s affiche', async ({ page }) => {
    let livrer = (): void => undefined;
    const attente = new Promise<void>((suite) => {
      livrer = suite;
    });
    await page.route('**/musaium/360.webp', async (route) => {
      await attente;
      await route.continue();
    });
    await page.setViewportSize(ORDINATEUR);
    await ouvrirLeCiel(page);
    await atlas(page)
      .getByRole('link', { name: /^Musaium/ })
      .hover();
    const apercu = atlas(page).locator('.atlas__apercu');
    await expect(apercu).toHaveCount(1);
    await expect(apercu).toBeHidden();
    livrer();

    await expect(apercu).toBeVisible();
    await expect(apercu).toContainText('Musaium');
  });

  for (const taille of [
    { width: 1024, height: 700 },
    { width: 1366, height: 650 },
    { width: 1920, height: 1000 },
  ]) {
    for (const texte of [16, 24] as const) {
      test(`CJ-13 · ${taille.width} × ${taille.height}, texte à ${texte} px : l aperçu de la dominante tient à l écran pendant le défilement`, async ({
        enTexteDe,
      }) => {
        const debords = await enTexteDe(
          texte,
          async (page) => {
            await page.setViewportSize(taille);
            await ouvrirLeCiel(page);
            await page.locator('.cookie-banner').getByRole('button').click();
            const lien = atlas(page).getByRole('link', { name: /^Musaium/ });
            const releves: number[] = [];
            for (let defile = 0; defile <= 400; defile += 50) {
              await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), defile);
              await viserAuClavier(lien);
              await expect(atlas(page).locator('.atlas__apercu')).toBeVisible();
              releves.push(
                await page.evaluate(async () => {
                  for (let image = 0; image < 3; image++) {
                    await new Promise(requestAnimationFrame);
                  }
                  const { top, bottom } = document
                    .querySelector('.atlas__apercu')!
                    .getBoundingClientRect();
                  const barre = document
                    .querySelector('nav.asili-nav')!
                    .getBoundingClientRect().bottom;
                  return Math.max(barre - top, bottom - innerHeight);
                }),
              );
            }
            return releves;
          },
          { reducedMotion: 'reduce' },
        );

        expect(debords).toHaveLength(9);
        expect(Math.max(...debords)).toBeLessThanOrEqual(0);
      });
    }
  }

  test('CJ-13 · au clavier, l aperçu quitte l écran avec son projet, puis revient avec lui', async ({
    page,
  }) => {
    const apercu = await ouvrirSurUnPortable(page);
    for (const [projet, hauteurs] of [
      [/^AtlanticBike/, [2000, 3300]],
      [/^Maria Naumenko/, [0]],
    ] as const) {
      const lien = atlas(page).getByRole('link', { name: projet });
      await lien.evaluate((element) =>
        element.scrollIntoView({ block: 'center', behavior: 'instant' }),
      );
      await viserAuClavier(lien);
      const depart = await page.evaluate(() => scrollY);
      await expect(apercu).toBeInViewport({ ratio: 1 });
      for (const top of hauteurs) {
        await page.evaluate((haut) => scrollTo({ top: haut, behavior: 'instant' }), top);
        await expect(lien).not.toBeInViewport();
        await expect(apercu).not.toBeInViewport();
      }
      await page.evaluate((haut) => scrollTo({ top: haut, behavior: 'instant' }), depart);
      await expect(apercu).toBeInViewport({ ratio: 1 });
    }

    expect(await apercu.count()).toBe(1);
  });

  test('CJ-13 · fenêtre réduite pendant le focus : l aperçu reste sous l en-tête', async ({
    page,
  }) => {
    const apercu = await ouvrirSurUnPortable(page);
    await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
    await viserAuClavier(atlas(page).getByRole('link', { name: /^Fourmizzz-Suite/ }));
    await expect(apercu).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 600 });
    const { height } = (await page.locator('nav.asili-nav').boundingBox())!;

    await expect.poll(async () => (await apercu.boundingBox())!.y).toBeGreaterThanOrEqual(height);
    expect(height).toBeGreaterThan(90);
  });

  test('CJ-13 · image refusée par le réseau : l aperçu s affiche quand même', async ({ page }) => {
    await page.route('**/atlanticbike/360.webp', (route) => route.abort());
    await page.setViewportSize(ORDINATEUR);
    await ouvrirLeCiel(page);
    await atlas(page)
      .getByRole('link', { name: /^AtlanticBike/ })
      .hover();

    await expect(atlas(page).locator('.atlas__apercu')).toBeVisible();
    await expect(atlas(page).locator('.atlas__apercu')).toContainText('Voir le projet');
  });

  test('CJ-13 · le fond de la phrase épouse son texte, centré sous le nom', async ({ page }) => {
    await page.setViewportSize(ORDINATEUR);
    await ouvrirLeCiel(page);
    const cadres = await atlas(page)
      .locator('.atlas__projet')
      .evaluateAll((projets) =>
        projets.map((projet) => {
          const phrase = projet.querySelector('.atlas__phrase')!;
          const fond = (phrase.querySelector('span') ?? phrase).getBoundingClientRect();
          const texte = document.createRange();
          texte.selectNodeContents(phrase);
          const bloc = phrase.getBoundingClientRect();
          const nom = projet.querySelector('.atlas__nom')!.getBoundingClientRect();
          return {
            marge: fond.width - texte.getBoundingClientRect().width,
            ecart: Math.abs(bloc.left + bloc.width / 2 - nom.left - nom.width / 2),
          };
        }),
      );

    expect(cadres).toHaveLength(13);
    expect(Math.max(...cadres.map(({ marge }) => marge))).toBeLessThanOrEqual(24);
    expect(Math.max(...cadres.map(({ ecart }) => ecart))).toBeLessThanOrEqual(2);
  });
});
