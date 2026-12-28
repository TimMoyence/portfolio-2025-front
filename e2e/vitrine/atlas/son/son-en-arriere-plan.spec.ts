import { expect, test } from '@playwright/test';
import {
  ACTIVER,
  COUPER,
  SILENCE,
  activerLeSon,
  arriverAvecUneEcoute,
  boutonDuSon,
  cacherLOnglet,
  cacherPuisMontrerLOnglet,
  ecouter,
  exigerLeSilenceAuRetour,
  volume,
} from './son';

test.describe('SON-2 · silence en arrière-plan', () => {
  test.beforeEach(async ({ page }) => {
    await arriverAvecUneEcoute(page);
  });

  test('SON-2 · onglet caché : contexte suspendu ; retour : le son reprend', async ({ page }) => {
    await activerLeSon(page);
    await cacherLOnglet(page, true);
    await expect.poll(async () => (await ecouter(page)).etats).toEqual(['suspended']);

    await cacherLOnglet(page, false);
    await expect.poll(() => volume(page)).toBeGreaterThan(0.001);
    await expect(boutonDuSon(page)).toHaveAccessibleName(COUPER);
  });

  test('SON-2 · son coupé, onglet caché puis montré : jamais de son', async ({ page }) => {
    await activerLeSon(page);
    await boutonDuSon(page, COUPER).click();
    await expect.poll(() => volume(page)).toBe(SILENCE);
    await exigerLeSilenceAuRetour(page);

    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
  });

  test('SON-2 · son jamais choisi : aucun contexte au retour', async ({ page }) => {
    await expect(boutonDuSon(page)).toHaveAccessibleName(ACTIVER);
    await cacherPuisMontrerLOnglet(page);

    expect((await ecouter(page)).etats).toEqual([]);
  });
});
