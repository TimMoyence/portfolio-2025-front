import { expect, test, type Page } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';

interface Zone {
  readonly nom: string;
  readonly fond: string;
  readonly flou: string;
  readonly arrets: readonly (readonly number[])[];
  readonly textes: readonly (readonly number[])[];
  readonly base: readonly number[];
}

const zonesDe = (page: Page): Promise<readonly Zone[]> =>
  page.evaluate(() => {
    const couleurs = (texte: string): number[][] =>
      [...texte.matchAll(/rgba?\(([^)]+)\)/g)].map(([, valeurs]) => {
        const [r, v, b, a = '1'] = valeurs.split(',');
        return [Number(r), Number(v), Number(b), Number(a)];
      });
    const sonde = document.createElement('div');
    sonde.style.backgroundColor = 'var(--bg)';
    document.body.append(sonde);
    const base = couleurs(getComputedStyle(sonde).backgroundColor)[0];
    sonde.remove();
    return [...document.querySelectorAll<HTMLElement>('.pari, app-atelier textarea, .avis')].map(
      (zone) => {
        const style = getComputedStyle(zone);
        const porteurs = [zone, ...zone.querySelectorAll<HTMLElement>('p')];
        return {
          nom: zone.className || zone.tagName.toLowerCase(),
          fond: style.backgroundImage,
          flou: style.backdropFilter,
          arrets: couleurs(style.backgroundImage),
          textes: porteurs.map((porteur) => couleurs(getComputedStyle(porteur).color)[0]),
          base,
        };
      },
    );
  });

const poser = (dessus: readonly number[], dessous: readonly number[]): number[] =>
  [0, 1, 2].map((canal) => dessus[3] * dessus[canal] + (1 - dessus[3]) * dessous[canal]);

const luminance = (couleur: readonly number[]): number => {
  const [r, v, b] = couleur.slice(0, 3).map((canal) => {
    const lineaire = canal / 255;
    return lineaire <= 0.04045 ? lineaire / 12.92 : ((lineaire + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
};

const contraste = (une: readonly number[], autre: readonly number[]): number => {
  const [claire, sombre] = [luminance(une), luminance(autre)].sort((a, b) => b - a);
  return (claire + 0.05) / (sombre + 0.05);
};

function verifierLesZones(zones: readonly Zone[]): void {
  expect(zones.length).toBeGreaterThan(0);
  for (const zone of zones) {
    expect(zone.fond, zone.nom).toContain('linear-gradient');
    expect(
      zone.arrets.some(([, , , alpha]) => alpha > 0 && alpha < 1),
      `${zone.nom} : un arrêt translucide`,
    ).toBe(true);
    expect(Number(/blur\(([\d.]+)px\)/.exec(zone.flou)?.[1] ?? 0), zone.nom).toBeGreaterThan(0);
    for (const arret of zone.arrets) {
      const fond = poser(arret, zone.base);
      for (const texte of zone.textes) {
        expect(contraste(poser(texte, fond), fond), zone.nom).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
}

async function verifierLeReseau(page: Page): Promise<void> {
  const reseau = page.locator('canvas.asili-field');
  await expect(reseau).toHaveCount(1);
  expect(await reseau.evaluate((toile) => getComputedStyle(toile).display)).not.toBe('none');
}

test.describe('FON-1 · le réseau flouté derrière la lecture', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    test(`${slug} → zones de lecture en dégradé translucide et flou, réseau affiché`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);

      verifierLesZones(await zonesDe(page));
      await verifierLeReseau(page);
    });
  }

  test.describe('mouvement réduit', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('automatiser-avec-ia → réseau toujours affiché', async ({ page }) => {
      await ouvrirLaFormation(page, 'automatiser-avec-ia');

      await verifierLeReseau(page);
    });
  });
});
