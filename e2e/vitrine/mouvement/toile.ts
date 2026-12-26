import { expect, test, type Page } from '@playwright/test';
import {
  sommetsDuCiel,
  type Sommet,
} from '../../../src/app/shared/components/cadre/constellation/ciel/ciel';
import {
  ANNEAU,
  type Figure,
} from '../../../src/app/shared/components/cadre/constellation/ciel/figures';
import { boiteDeLaFiche } from '../../../src/app/shared/components/atlas/trajectoire';
import { sommetsDuContour } from '../../../src/app/shared/components/cadre/constellation/formes';
import { REQUETE_MOUVEMENT_REDUIT } from '../../../src/cours/runtime/core/ecran/mouvement';
import { sansContenu } from '../ouvrir';

export const placer = (page: Page, selecteur: string, haut: number): Promise<void> =>
  page
    .locator(selecteur)
    .first()
    .evaluate(async (element, voulu) => {
      await document.fonts.ready;
      const ecart = element.getBoundingClientRect().top - voulu;
      if (Math.abs(ecart) < 0.5) return;
      await new Promise((defile) => {
        addEventListener('scroll', defile, { once: true });
        const depart = scrollY;
        scrollBy({ top: ecart, behavior: 'instant' });
        if (scrollY !== depart) return;
        removeEventListener('scroll', defile);
        defile(undefined);
      });
    }, haut);

export const TOILE_DE_FOND = 'canvas.asili-field';
export const COUCHE_DE_LA_TETE = '.hero canvas.couche-de-nuit';
export const COUCHE_DE_LA_BANDE = '.cta canvas.couche-de-nuit';
export const COUCHE_DE_LA_METHODE = '.ai-method canvas.couche-de-nuit';

const TEXTES =
  'h1, h2, h3, h4, h5, h6, .kicker, p, li, blockquote, dt, dd, figcaption, .ai-t, .ai-d, a:not(app-atlas a), button, summary, .hero-meta-rows .row, label';

export interface Cadre {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export const cadresDesTextes = (page: Page, zone = 'body'): Promise<Cadre[]> =>
  page.locator(zone).evaluateAll(
    (racines, textes) =>
      racines
        .flatMap((racine) => [
          ...racine.querySelectorAll(textes),
          ...(racine.matches(textes) ? [racine] : []),
        ])
        .filter((element) => element.checkVisibility({ visibilityProperty: true }))
        .map((element) => {
          const etendue = document.createRange();
          etendue.selectNodeContents(element);
          const { left, top, width, height } = etendue.getBoundingClientRect();
          return { left, top, width, height };
        })
        .filter(({ top, width, height }) => width > 0 && top + height > 0 && top < innerHeight),
    TEXTES,
  );

export const lignesDesMots = (page: Page, selecteur: string): Promise<Cadre[]> =>
  page.locator(selecteur).evaluateAll((mots) =>
    mots.flatMap((mot) => {
      const etendue = document.createRange();
      etendue.selectNodeContents(mot);
      return [...etendue.getClientRects()].map(({ left, top, width, height }) => ({
        left,
        top,
        width,
        height,
      }));
    }),
  );

export const distanceAuxTextes = (
  { x, y }: { readonly x: number; readonly y: number },
  cadres: readonly Cadre[],
): number =>
  Math.min(
    ...cadres.map(({ left, top, width, height }) =>
      Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - top - height)),
    ),
  );

export const redessiner = async (page: Page): Promise<void> => {
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await page.clock.runFor(100);
};

export const effacerLesTextes = async (page: Page): Promise<void> => {
  await page.addStyleTag({ content: `:is(${TEXTES}) { visibility: hidden !important; }` });
  await redessiner(page);
};

export const cacherLOnglet = (page: Page, cache: boolean): Promise<void> =>
  page.evaluate((valeur) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => valeur });
    document.dispatchEvent(new Event('visibilitychange'));
  }, cache);

export const defilerDUneImage = async (page: Page, pas: number): Promise<void> => {
  await page.evaluate((ecart) => scrollBy({ top: ecart, behavior: 'instant' }), pas);
  const avant = await image(page);
  await expect(async () => {
    await page.clock.runFor(17);
    expect(await image(page)).not.toBe(avant);
  }).toPass({ intervals: [0] });
  await cacherLOnglet(page, true);
};

export const afficherLaBarreDAdresse = async (page: Page): Promise<Cadre> => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'innerHeight', { get: () => 722 });
  });
  return { left: 0, top: 0, width: 375, height: 722 };
};

export async function passerEnMouvementReduit(page: Page): Promise<void> {
  const recu = page.evaluate(
    (requete) =>
      new Promise<void>((recevoir) =>
        matchMedia(requete).addEventListener('change', () => recevoir(), { once: true }),
      ),
    REQUETE_MOUVEMENT_REDUIT,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await recu;
}

export async function redimensionnerLEcran(
  page: Page,
  taille: { width: number; height: number },
): Promise<void> {
  await page.setViewportSize(taille);
  await expect
    .poll(() =>
      page.evaluate((selecteur) => {
        const toile = document.querySelector<HTMLCanvasElement>(selecteur);
        const densite = Math.min(devicePixelRatio || 1, 2);
        return (
          toile?.width === Math.floor(innerWidth * densite) &&
          toile.height === Math.floor(innerHeight * densite)
        );
      }, TOILE_DE_FOND),
    )
    .toBe(true);
}

export async function preparerLaToile(page: Page, premiereGraine = 42): Promise<void> {
  await sansContenu(page);
  await page.clock.install();
  await semer(page, premiereGraine);
}

export async function semer(page: Page, premiereGraine: number): Promise<void> {
  await page.addInitScript((depart) => {
    let graine = depart;
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value: (tableau: Uint32Array) => {
        for (let index = 0; index < tableau.length; index++) {
          graine = graine === 0 ? 0 : (graine * 1664525 + 1013904223) >>> 0;
          tableau[index] = graine;
        }
        return tableau;
      },
    });
  }, premiereGraine);
}

const releverLOpacite = (
  page: Page,
  selecteur: string,
  { left, top, width, height }: Cadre,
): Promise<{ readonly somme: number; readonly maximum: number }> =>
  page.evaluate(
    ([toileVisee, gauche, haut, largeur, hauteur]) => {
      const toile = document.querySelector<HTMLCanvasElement>(toileVisee);
      const contexte = toile?.getContext('2d');
      if (!toile || !contexte) return { somme: -1, maximum: -1 };
      const boite = toile.getBoundingClientRect();
      const echelle = toile.width / boite.width;
      const { data } = contexte.getImageData(
        Math.round((gauche - boite.left) * echelle),
        Math.round((haut - boite.top) * echelle),
        Math.round(largeur * echelle) + 1,
        Math.round(hauteur * echelle) + 1,
      );
      let somme = 0;
      let maximum = 0;
      for (let index = 3; index < data.length; index += 4) {
        somme += data[index];
        maximum = Math.max(maximum, data[index]);
      }
      return { somme, maximum };
    },
    [selecteur, left, top, width, height] as const,
  );

export const sommeDOpacite = async (page: Page, selecteur: string, cadre: Cadre): Promise<number> =>
  (await releverLOpacite(page, selecteur, cadre)).somme;

export const eclatMaximal = async (page: Page, selecteur: string, cadre: Cadre): Promise<number> =>
  (await releverLOpacite(page, selecteur, cadre)).maximum;

export const ecranDe = (page: Page): Cadre => {
  const taille = page.viewportSize();
  if (!taille) throw new Error('écran sans taille');
  return { left: 0, top: 0, width: taille.width, height: taille.height };
};

export const opaciteAutour = async (
  page: Page,
  selecteur: string,
  x: number,
  y: number,
  demiCote: number,
): Promise<number> => {
  const cote = 2 * demiCote;
  const cadre = { left: x - demiCote, top: y - demiCote, width: cote, height: cote };
  return (await releverLOpacite(page, selecteur, cadre)).maximum;
};

export const figureDuCiel = (
  nom: string,
  cadre: Cadre,
): Pick<Figure, 'segments'> & { readonly sommets: readonly Sommet[] } => {
  const figure = ANNEAU.find((candidate) => candidate.nom === nom);
  if (figure === undefined) throw new Error(`${nom} inconnue`);
  return { segments: figure.segments, sommets: sommetsDuCiel(figure, cadre) };
};

export const image = (page: Page, selecteur = TOILE_DE_FOND): Promise<string> =>
  page.evaluate(
    (toileVisee) => document.querySelector<HTMLCanvasElement>(toileVisee)?.toDataURL() ?? '',
    selecteur,
  );

export const centres = (page: Page, selecteur: string) =>
  page.locator(selecteur).evaluateAll((elements) =>
    elements.map((element) => {
      const boite = element.getBoundingClientRect();
      return { x: boite.left + boite.width / 2, y: boite.top + boite.height / 2 };
    }),
  );

export const opacitesSurChaque = async (
  page: Page,
  selecteur: string,
  toile = TOILE_DE_FOND,
): Promise<number[]> => {
  const opacites: number[] = [];
  for (const { x, y } of await centres(page, selecteur)) {
    opacites.push(await opaciteAutour(page, toile, x, y, 3));
  }
  return opacites;
};

export async function exigerUnPointSurChaque(
  page: Page,
  selecteur: string,
  toile = TOILE_DE_FOND,
): Promise<void> {
  const opacites = await opacitesSurChaque(page, selecteur, toile);
  expect(opacites.length).toBeGreaterThan(1);
  expect(Math.min(...opacites)).toBeGreaterThanOrEqual(120);
}

async function sommetsAllumesDuContour(page: Page, selecteur: string): Promise<number> {
  const boite = await page.locator(selecteur).first().boundingBox();
  if (!boite) throw new Error(`${selecteur} sans boîte`);
  let allumes = 0;
  for (const { x, y } of sommetsDuContour({
    left: boite.x,
    top: boite.y,
    width: boite.width,
    height: boite.height,
  })) {
    if ((await opaciteAutour(page, TOILE_DE_FOND, x, y, 6)) >= 120) allumes += 1;
  }
  return allumes;
}

export const contourApresDefilement = async (page: Page, pas: number): Promise<number> => {
  await contourDeLaPremiereCarteSurvolee(page);
  await defilerDUneImage(page, pas);
  return sommetsAllumesDuContour(page, '.proj');
};

export async function contourDeLaPremiereCarteSurvolee(page: Page): Promise<number> {
  const carte = page.locator('.proj').first();
  await carte.scrollIntoViewIfNeeded();
  await carte.hover();
  await page.clock.runFor(2000);
  return sommetsAllumesDuContour(page, '.proj');
}

export const ETOILES_ET_POINTS = 620 + 80;

export function surUnGrandEcran(): void {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  test.beforeEach(async ({ page }) => {
    await compterLesMarques(page);
    await preparerLaToile(page);
  });
}

export const compterLesMarques = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const dessins: number[] = [];
    Object.assign(window, { dessins });
    const dessiner = WebGL2RenderingContext.prototype.drawArraysInstanced;
    Object.defineProperty(WebGL2RenderingContext.prototype, 'drawArraysInstanced', {
      value(this: WebGL2RenderingContext, ...appel: [number, number, number, number]) {
        dessins.push(appel[3]);
        return dessiner.apply(this, appel);
      },
    });
  });

export const marquesDessinees = (page: Page): Promise<number[]> =>
  page.evaluate(() => [...(Reflect.get(window, 'dessins') as number[])]);

const surUneToile = (graine: number): void => {
  test.use({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 });
  test.beforeEach(async ({ page }) => {
    await preparerLaToile(page, graine);
  });
};

export const surLaToile = (): void => surUneToile(42);

export const surUneToileSansSemis = (): void => surUneToile(0);

export function sansMouvement(): void {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
}

const LOIN_D_UNE_ETOILE = 25;

export const boiteDeTete = (page: Page, defile = 0): Cadre => {
  const { width, height } = ecranDe(page);
  return boiteDeLaFiche(width, height, defile);
};

export const lireLaFigure = async (
  page: Page,
  toile: string,
  nom: string,
  boite = boiteDeTete(page),
) => {
  const { segments, sommets } = figureDuCiel(nom, boite);
  const etoiles: number[] = [];
  for (const { x, y } of sommets) etoiles.push(await opaciteAutour(page, toile, x, y, 1));
  const traits: number[] = [];
  for (const [depart, arrivee] of segments) {
    const de = sommets[depart];
    const vers = sommets[arrivee];
    const lus: number[] = [];
    for (const part of [0.35, 0.5, 0.65, 0.8]) {
      const point = { x: de.x + (vers.x - de.x) * part, y: de.y + (vers.y - de.y) * part };
      const ecart = Math.min(...sommets.map(({ x, y }) => Math.hypot(x - point.x, y - point.y)));
      if (ecart > LOIN_D_UNE_ETOILE) {
        lus.push(await opaciteAutour(page, toile, point.x, point.y, 1));
      }
    }
    if (lus.length > 0) traits.push(Math.min(...lus));
  }
  return { etoiles, traits };
};

export async function allerAuxRealisations(page: Page): Promise<void> {
  await page
    .locator('nav.asili-nav a[href$="/projets"]')
    .first()
    .evaluate((lien: HTMLAnchorElement) => lien.click());
  await page.waitForURL(/\/projets$/);
  await expect(page.locator('app-projets')).toHaveCount(1);
}

export const exigerCassiopeeEntiere = async (page: Page, boite = boiteDeTete(page)) => {
  const { etoiles, traits } = await lireLaFigure(page, COUCHE_DE_LA_TETE, 'Cassiopée', boite);
  expect(etoiles).toHaveLength(5);
  expect(Math.min(...etoiles)).toBeGreaterThan(180);
  expect(traits).toHaveLength(4);
  expect(Math.min(...traits)).toBeGreaterThan(0.33 * 255);
  expect(Math.max(...traits)).toBeLessThanOrEqual(0.5 * 255 + 2);
};
