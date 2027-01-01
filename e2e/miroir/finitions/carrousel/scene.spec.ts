import { expect, test, type Page } from '@playwright/test';
import { NUIT } from '../../../palette/nuit';
import { baseSsr } from '../../../porte-ssr';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import {
  attendreUnNouveauDessin,
  dessins,
  laisserPasser,
  ouvrirSurLaScene,
  positions,
} from '../../lieu/scene';
import { avancer, tenirLeTemps } from '../accueil/horloge';
import { textesTropPales } from '../reseau/fond';
import { allerALaRonde, apres, ouvrirLaRondeEnScene, ronde, slugAuMilieu } from './file';

const imagesDemandees = (page: Page): (() => readonly string[]) => {
  const demandes = new Set<string>();
  page.on('request', (requete) => {
    const { pathname } = new URL(requete.url());
    if (pathname.startsWith('/assets/images/projects/')) {
      demandes.add(pathname.slice(0, pathname.lastIndexOf('/')));
    }
  });
  return () => [...demandes];
};

const BORD_DE_L_ECRAN = 0.045 / 3.5;

const APERCUS: Readonly<Record<string, string>> = {
  'maria-naumenko': '/assets/images/projects/sites/maria-naumenko-en-ligne/480.webp',
  musaium: '/assets/images/projects/apps/musaium/480.webp',
};

const ressemblance = async (page: Page, slug: string, decalage: number): Promise<number> => {
  const cadre = ronde(page).locator(`a[href$="/projets/${slug}"] .cadre`);
  const boite = (await cadre.boundingBox())!;
  const image = (await page.screenshot()).toString('base64');
  const source = APERCUS[slug];
  return page.evaluate(
    async ({ image, source, boite, decalage, BORD_DE_L_ECRAN }) => {
      const lire = async (adresse: string): Promise<ImageBitmap> =>
        createImageBitmap(await (await fetch(adresse)).blob());
      const [vue, modele] = [await lire(`data:image/png;base64,${image}`), await lire(source)];
      const cote = 64;
      const gris = (
        bitmap: ImageBitmap,
        x: number,
        y: number,
        largeur: number,
        hauteur: number,
      ): number[] => {
        const pinceau = new OffscreenCanvas(cote, cote).getContext('2d')!;
        pinceau.drawImage(bitmap, x, y, largeur, hauteur, 0, 0, cote, cote);
        const { data } = pinceau.getImageData(0, 0, cote, cote);
        return Array.from({ length: cote * cote }, (_, i) => data[i * 4 + 1]);
      };
      const echelle = vue.width / innerWidth;
      const ratio = modele.width / modele.height;
      const largeur = Math.min(boite.width, boite.height * ratio);
      const gauche = boite.x + (boite.width - largeur) / 2 + decalage;
      const bord = boite.height * BORD_DE_L_ECRAN;
      const a = gris(
        vue,
        (gauche + bord) * echelle,
        (boite.y + bord) * echelle,
        (largeur - 2 * bord) * echelle,
        (boite.height - 2 * bord) * echelle,
      );
      const b = gris(modele, 0, 0, modele.width, modele.height);
      const moyenne = (valeurs: number[]): number =>
        valeurs.reduce((somme, valeur) => somme + valeur, 0) / valeurs.length;
      const [ma, mb] = [moyenne(a), moyenne(b)];
      let [ab, aa, bb] = [0, 0, 0];
      for (const [i, valeur] of a.entries()) {
        ab += (valeur - ma) * (b[i] - mb);
        aa += (valeur - ma) ** 2;
        bb += (b[i] - mb) ** 2;
      }
      return ab / Math.sqrt(aa * bb);
    },
    { image, source, boite, decalage, BORD_DE_L_ECRAN },
  );
};

const exigerLEcranSousLeLien = async (
  page: Page,
  slug: string,
  laisserVivre?: () => Promise<void>,
): Promise<void> => {
  await expect
    .poll(
      async () => {
        await laisserVivre?.();
        return ressemblance(page, slug, 0);
      },
      { timeout: 15_000, message: slug },
    )
    .toBeGreaterThan(0.8);
  const juste = await ressemblance(page, slug, 0);
  for (const decalage of [-6, 6]) {
    expect(juste).toBeGreaterThan(await ressemblance(page, slug, decalage));
  }
};

for (const viewport of [ORDINATEUR, TELEPHONE]) {
  test(`CAR-3 · à ${viewport.width} px, l’écran se dresse exactement sous son lien`, async ({
    page,
  }) => {
    test.slow();
    await tenirLeTemps(page);
    await ouvrirLaRondeEnScene(page, viewport);
    await exigerLEcranSousLeLien(page, 'maria-naumenko', () => avancer(page, 4, 250));
    await page.evaluate(() => scrollBy({ top: -90, behavior: 'instant' }));
    await exigerLEcranSousLeLien(page, 'maria-naumenko', () => avancer(page, 4, 250));

    expect(await textesTropPales(page)).toEqual([]);
    await expect(ronde(page).locator('img')).toHaveCount(0);
    const touches = await ronde(page)
      .locator('a[href$="/projets/maria-naumenko"]')
      .evaluate((lien) => {
        const { x, y, width, height } = lien.querySelector('.cadre')!.getBoundingClientRect();
        return [0.1, 0.5, 0.9].map(
          (part) =>
            document.elementFromPoint(x + width * part, y + height * part)?.closest('a') === lien,
        );
      });
    expect(touches).toEqual([true, true, true]);
  });
}

test('CAR-3 · seuls le milieu et ses deux voisins de chaque côté chargent leur image', async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize(ORDINATEUR);
  const demandees = imagesDemandees(page);
  await ouvrirSurLaScene(page, '/projets/schema-atlas');
  await laisserPasser(page, 1500);
  expect(demandees().filter((dossier) => !dossier.includes('schema-atlas'))).toEqual([]);

  await allerALaRonde(page);
  await expect.poll(() => demandees().length, { timeout: 15_000 }).toBe(5);
  await laisserPasser(page, 1500);

  expect(demandees()).toHaveLength(5);
});

test('CAR-3 · servie par le serveur, une fiche courte ne demande rien pour sa file', async ({
  page,
}) => {
  test.slow();
  expect(baseSsr, 'le rendu serveur doit être fourni').not.toBe('');
  await page.setViewportSize(ORDINATEUR);
  const demandees = imagesDemandees(page);
  await ouvrirSurLaScene(page, `${baseSsr}/fr/projets/schema-atlas`);
  await laisserPasser(page, 1500);

  expect(demandees().filter((dossier) => !dossier.includes('schema-atlas'))).toEqual([]);
});

test.describe('en mouvement réduit', () => {
  test.use({ viewport: ORDINATEUR, contextOptions: { reducedMotion: 'reduce' } });

  test('CAR-3 · la scène suit la file', async ({ page }) => {
    test.slow();
    await ouvrirLaRondeEnScene(page);
    await exigerLEcranSousLeLien(page, 'maria-naumenko');
    await apres(page).click();
    await expect.poll(() => slugAuMilieu(page)).toBe('musaium');

    await exigerLEcranSousLeLien(page, 'musaium');
    await expect(ronde(page).locator('img')).toHaveCount(0);
  });
});

test('CAR-3 · rien ne se dessine sur le papier, et la tête retrouve son écran', async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize(ORDINATEUR);
  await ouvrirSurLaScene(page, '/projets/atlanticbike');
  await laisserPasser(page, 1500);
  const ouverture = (await positions(page)).at(-1)!;
  await page.locator('.papier').evaluate((papier) => {
    const { top } = papier.getBoundingClientRect();
    scrollTo({ top: top + scrollY + 60, behavior: 'instant' });
  });
  await laisserPasser(page, 400);
  const surLePapier = await dessins(page);
  await laisserPasser(page, 800);
  expect(await dessins(page)).toBe(surLePapier);

  await allerALaRonde(page);
  await attendreUnNouveauDessin(page);
  const enBas = (await positions(page)).at(-1);
  expect(enBas).not.toBe(ouverture);
  await page.evaluate(() => {
    window.temoinDeLaScene.positions = [];
    scrollTo({ top: 0, behavior: 'instant' });
  });

  await expect.poll(() => positions(page)).toContain(ouverture);
});

test('CAR-3 · les écrans et leurs reflets ne se lisent pas à travers le menu', async ({ page }) => {
  test.slow();
  await ouvrirLaRondeEnScene(page);
  const menu = page.locator('.asili-nav');
  await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  const bas = await ronde(page).evaluate((section) => section.getBoundingClientRect().height);
  for (const part of [0.45, 0.6, 0.7, 0.75]) {
    await allerALaRonde(page);
    await page.evaluate((top) => scrollBy({ top, behavior: 'instant' }), bas * part);
    await expect(menu).toHaveCSS('background-color', NUIT);
  }
});

for (const viewport of [{ width: 1024, height: 768 }, TELEPHONE]) {
  test(`CAR-3 · à ${viewport.width} px, la fin des reflets ne se lit pas à travers le menu`, async ({
    page,
  }) => {
    test.slow();
    await ouvrirLaRondeEnScene(page, viewport);
    const { bas, hauteur } = await ronde(page)
      .locator('.milieu .cadre')
      .evaluate((cadre) => {
        const { bottom, height } = cadre.getBoundingClientRect();
        return { bas: bottom, hauteur: height };
      });
    await page.evaluate((top) => scrollBy({ top, behavior: 'instant' }), bas + hauteur - 12);

    await expect(page.locator('.asili-nav')).toHaveCSS('background-color', NUIT);
  });
}
