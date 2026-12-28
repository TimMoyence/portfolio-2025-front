import { expect, test, type Page } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { ouvrirLaFormation } from '../../vitrine/ouvrir';
import { alphaDe, couleursDe, rapportDeContraste } from '../../../src/testing/rendu/contraste';
import { baseDe, fondsSur } from './contraste';

interface Zone {
  readonly nom: string;
  readonly fond: string;
  readonly flou: string;
  readonly textes: readonly string[];
}

const zonesDe = (page: Page): Promise<readonly Zone[]> =>
  page.locator('.hypothese, app-atelier textarea, .avis').evaluateAll((zones) =>
    zones.map((zone) => {
      const style = getComputedStyle(zone);
      return {
        nom: zone.className || zone.tagName.toLowerCase(),
        fond: style.backgroundImage,
        flou: style.backdropFilter,
        textes: [zone, ...zone.querySelectorAll('p')].map(
          (porteur) => getComputedStyle(porteur).color,
        ),
      };
    }),
  );

function verifierLesZones(zones: readonly Zone[], base: string): void {
  expect(zones.length).toBeGreaterThan(0);
  for (const zone of zones) {
    expect(zone.fond, zone.nom).toContain('linear-gradient');
    expect(
      couleursDe(zone.fond).some((arret) => alphaDe(arret) > 0 && alphaDe(arret) < 1),
      `${zone.nom} : un arrêt translucide`,
    ).toBe(true);
    expect(Number(/blur\(([\d.]+)px\)/.exec(zone.flou)?.[1] ?? 0), zone.nom).toBeGreaterThan(0);
    for (const fond of fondsSur(base, zone.fond)) {
      for (const texte of zone.textes) {
        expect(rapportDeContraste(texte, fond), zone.nom).toBeGreaterThanOrEqual(4.5);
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

      verifierLesZones(await zonesDe(page), await baseDe(page));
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
