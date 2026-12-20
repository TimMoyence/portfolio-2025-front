import { expect, test } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../porte-ssr';

const JETON = '6f0e3c1a-9b2d-4c8e-a1f7-3d5b9e2c4a10';

const ARRIVEE_FR = '/fr/formations/automatiser-avec-ia';
const ARRIVEE_EN = '/en/formations/automatiser-avec-ia';

const ANCIENNES: ReadonlyArray<readonly [string, string]> = [
  ['/formations/ia-solopreneurs', ARRIVEE_FR],
  ['/fr/formations/ia-solopreneurs', ARRIVEE_FR],
  ['/en/formations/ia-solopreneurs', ARRIVEE_EN],
  ['/formations/ia-solopreneurs/toolkit', ARRIVEE_FR],
  ['/en/formations/ia-solopreneurs/toolkit', ARRIVEE_EN],
  [`/fr/formations/ia-solopreneurs/toolkit/${JETON}`, ARRIVEE_FR],
  [`/en/formations/ia-solopreneurs/toolkit/${JETON}?utm_source=mail`, ARRIVEE_EN],
  ['/fr/formations/ia-solopreneurs/', ARRIVEE_FR],
  ['/fr//formations//ia-solopreneurs', ARRIVEE_FR],
  ['/FR/Formations/IA-Solopreneurs?x=1', ARRIVEE_FR],
];

test.describe('CAT-2 · les adresses d’IA solopreneurs mènent à « Automatiser »', () => {
  exigerLaPorteSsr();

  for (const [ancienne, arrivee] of ANCIENNES) {
    test(`CAT-2 · ${ancienne} → une seule 301 vers ${arrivee}`, async ({ request }) => {
      const reponse = await request.get(`${baseSsr}${ancienne}`, { maxRedirects: 0 });

      expect([reponse.status(), reponse.headers()['location']]).toEqual([301, arrivee]);
    });
  }

  test('CAT-2 · la page d’arrivée se lit', async ({ page }) => {
    await page.goto(`${baseSsr}/fr/formations/ia-solopreneurs/toolkit/${JETON}`);

    await expect(page).toHaveURL(`${baseSsr}${ARRIVEE_FR}`);
    await expect(page.locator('h1')).toHaveText('Automatiser une tâche sans perdre la main');
  });

  test('CAT-2 · une adresse qui ne partage que le début n’est pas redirigée', async ({
    request,
  }) => {
    const reponse = await request.get(`${baseSsr}/fr/formations/ia-solopreneurs-bis`, {
      maxRedirects: 0,
    });

    expect(reponse.status()).toBe(404);
  });
});
