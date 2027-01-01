import type { Locator, Page, ViewportSize } from '@playwright/test';
import { ouvrirSurLaScene } from '../../lieu/scene';

interface Horloge {
  images: number;
  ecart: number;
  reprendre: () => void;
}

declare global {
  interface Window {
    horloge: Horloge;
  }
}

const SANS_ARRET = Number.MAX_SAFE_INTEGER;

export async function tenirLeTemps(page: Page, images = SANS_ARRET, ecart = 0): Promise<void> {
  await page.addInitScript(
    ({ images, ecart }) => {
      const demander = window.requestAnimationFrame.bind(window);
      let instant = 0;
      let retenues: FrameRequestCallback[] = [];
      const jouer = (suite: FrameRequestCallback): void => {
        if (horloge.images <= 0) {
          retenues.push(suite);
          return;
        }
        const avant = window.temoinDeLaScene.dessins;
        instant = Math.max(instant + horloge.ecart, performance.now());
        suite(instant);
        if (window.temoinDeLaScene.dessins > avant) horloge.images -= 1;
      };
      const horloge = {
        images,
        ecart,
        reprendre: () => {
          const aJouer = retenues;
          retenues = [];
          for (const suite of aJouer) demander(() => jouer(suite));
        },
      };
      window.horloge = horloge;
      window.requestAnimationFrame = (suite) => demander(() => jouer(suite));
    },
    { images, ecart },
  );
}

export async function attendreLArret(page: Page): Promise<void> {
  await page.waitForFunction(() => window.horloge.images <= 0, undefined, { polling: 50 });
}

export async function avancer(page: Page, images: number, ecart: number): Promise<void> {
  await page.evaluate(
    ({ images, ecart }) => {
      window.horloge.images = images;
      window.horloge.ecart = ecart;
      window.horloge.reprendre();
    },
    { images, ecart },
  );
  await attendreLArret(page);
}

export async function allerAuChapitre(page: Page, chapitre: Locator): Promise<void> {
  await chapitre.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    scrollTo({ top: top + scrollY + (height - innerHeight) / 2, behavior: 'instant' });
  });
  await avancer(page, 20, 250);
}

export async function ouvrirEnTenantLeTemps(
  page: Page,
  taille: ViewportSize,
  chemin: string,
): Promise<void> {
  await page.setViewportSize(taille);
  await tenirLeTemps(page);
  await ouvrirSurLaScene(page, chemin);
}
