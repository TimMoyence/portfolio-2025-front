import type { Page } from '@playwright/test';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { contientLaTroisD } from '../../lieu/scene';

interface TexteLu {
  readonly texte: string;
  readonly couleur: string;
  readonly x: number;
  readonly y: number;
  readonly largeur: number;
  readonly hauteur: number;
}

const LUMINANCE_MINIMALE = 4.5;

export const retenirLaTroisD = async (page: Page): Promise<void> => {
  await page.route(/\.js(\?|$)/, async (route) => {
    const reponse = await route.fetch();
    if (contientLaTroisD(await reponse.text())) return;
    await route.fulfill({ response: reponse });
  });
};

const textesAffiches = (page: Page): Promise<readonly TexteLu[]> =>
  page.evaluate(() => {
    const lus = [];
    const surLeQuai = (element: Element | null): boolean => {
      for (let e = element; e && e !== document.body; e = e.parentElement) {
        if (/^rgb\(/.test(getComputedStyle(e).backgroundColor)) return false;
      }
      return true;
    };
    const marcheur = document.createTreeWalker(
      document.querySelector('app-root')!,
      NodeFilter.SHOW_TEXT,
    );
    for (let noeud = marcheur.nextNode(); noeud; noeud = marcheur.nextNode()) {
      const parent = noeud.parentElement!;
      const texte = noeud.textContent!.trim();
      if (!texte || parent.closest('.sr-only, .skip-link, app-cookie-banner, nav')) continue;
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (!surLeQuai(parent)) continue;
      const portee = document.createRange();
      portee.selectNodeContents(noeud);
      for (const { x, y, width, height } of portee.getClientRects()) {
        if (width < 2 || y < 0 || y + height > innerHeight) continue;
        if (x < 0 || x + width > innerWidth) continue;
        lus.push({
          texte: texte.slice(0, 40),
          couleur: getComputedStyle(parent).color,
          x,
          y,
          largeur: width,
          hauteur: height,
        });
      }
    }
    return lus;
  });

export async function pixels(
  page: Page,
  zones: readonly Pick<TexteLu, 'x' | 'y' | 'largeur' | 'hauteur'>[],
): Promise<readonly string[]> {
  const image = (await page.screenshot({ animations: 'disabled' })).toString('base64');
  return page.evaluate(
    async ({ image, zones }) => {
      const vue = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${image}`)).blob(),
      );
      const pinceau = new OffscreenCanvas(vue.width, vue.height).getContext('2d')!;
      pinceau.drawImage(vue, 0, 0);
      const echelle = vue.width / innerWidth;
      return zones.map(({ x, y, largeur, hauteur }) => {
        const { data } = pinceau.getImageData(
          Math.round(x * echelle),
          Math.round(y * echelle),
          Math.max(1, Math.round(largeur * echelle)),
          Math.max(1, Math.round(hauteur * echelle)),
        );
        let claire = [0, 0, 0];
        for (let i = 0; i < data.length; i += 4) {
          const somme = data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1;
          if (somme > claire[0] * 0.3 + claire[1] * 0.6 + claire[2] * 0.1) {
            claire = [data[i], data[i + 1], data[i + 2]];
          }
        }
        return `rgb(${claire.join(', ')})`;
      });
    },
    { image, zones },
  );
}

export async function textesTropPales(page: Page): Promise<readonly string[]> {
  const textes = await textesAffiches(page);
  const encre = await page.addStyleTag({
    content:
      '* { transition: none !important; color: transparent !important; text-shadow: none !important; }',
  });
  const fonds = await pixels(page, textes);
  await encre.evaluate((style) => (style as HTMLStyleElement).remove());
  return textes.flatMap(({ texte, couleur }, rang) => {
    const contraste = rapportDeContraste(couleur, fonds[rang]);
    return contraste < LUMINANCE_MINIMALE
      ? [`${texte} : ${contraste.toFixed(2)} sur ${fonds[rang]}`]
      : [];
  });
}

export const couleursDuQuai = (page: Page): Promise<readonly string[]> =>
  page.locator('app-lieu').evaluate((lieu) => {
    const style = getComputedStyle(lieu);
    return ['--haut', '--milieu', '--horizon'].map((nom) => style.getPropertyValue(nom).trim());
  });

export async function colonneDuFond(page: Page): Promise<readonly string[]> {
  const { width, height } = page.viewportSize()!;
  return pixels(
    page,
    [0.12, 0.3, 0.45, 0.55].map((part) => ({
      x: width - 3,
      y: Math.round(height * part),
      largeur: 1,
      hauteur: 1,
    })),
  );
}

export async function marcheSousLeMenu(page: Page): Promise<number> {
  const bas = await page
    .locator('.asili-nav__inner')
    .evaluate((menu) => menu.getBoundingClientRect().bottom);
  const x = page.viewportSize()!.width - 3;
  const bords = await pixels(
    page,
    [bas - 3, bas + 3].map((y) => ({ x, y, largeur: 1, hauteur: 1 })),
  );
  const [dessus, dessous] = bords.map((bord) => bord.match(/\d+/g)!.map(Number));
  return Math.max(...dessus.map((canal, rang) => Math.abs(canal - dessous[rang])));
}
