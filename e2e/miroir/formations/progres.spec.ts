import { expect, test, type Page } from '@playwright/test';
import { z } from 'zod';
import { zAuthResponseDto, zProgresDUneFormationDto } from '../../../contrat/zod.gen';
import { buildAuthSession, buildAuthUser } from '../../../src/testing/factories/auth.factory';
import { buildProgres } from '../../../src/testing/factories/formations/atelier.factory';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { exigerLeNouvelHabillage } from '../comptes/habillage';
import { auxDeuxTailles } from './deux-tailles';
import { ancienVernis } from './vernis';

const PROGRES = [buildProgres({ casRefaits: 1, avant: 0, apres: 100 })];

const ouvrirEnPanne = async (page: Page): Promise<{ reparer: () => void }> => {
  let enPanne = true;
  const session = buildAuthSession({ user: buildAuthUser({ roles: ['admin'] }) });
  await intercepterApi(page, (route, chemin) => {
    if (chemin.endsWith('/auth/refresh')) return servirJson(route, zAuthResponseDto, session);
    if (!chemin.endsWith('/ateliers/progres')) return servirSansContenu(route);
    return enPanne
      ? servirRefus(route, 503, { status: 503 })
      : servirJson(route, z.array(zProgresDUneFormationDto), PROGRES);
  });
  await page.goto('/profil/progres-des-formations');
  return {
    reparer: () => {
      enPanne = false;
    },
  };
};

auxDeuxTailles('FOR-2 · les progrès', () => {
  test('FOR-2 · la panne puis les progrès lus se montrent sur papier, sous un titre de nuit', async ({
    page,
  }) => {
    const { reparer } = await ouvrirEnPanne(page);
    const reessayer = page.getByRole('button', { name: 'Réessayer' });
    await exigerLeNouvelHabillage(page, reessayer);
    await expect(page.locator('.tete-de-nuit h1')).toHaveText('Progrès des formations');

    reparer();
    await reessayer.click();
    const total = page.locator('.progres__total');
    await expect(total).toHaveText('1 cas refait · 0 % avant · 100 % après');
    await exigerLeNouvelHabillage(page, total);
    expect(await ancienVernis(page.locator('main'))).toEqual([]);
  });
});
