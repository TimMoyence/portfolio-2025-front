import { expect, test } from '@playwright/test';
import { z } from 'zod';
import {
  zAuthResponseDto,
  zCasRefaitRequestDto,
  zProgresDUneFormationDto,
} from '../../contrat/zod.gen';
import { buildAuthSession, buildAuthUser } from '../../src/testing/factories/auth.factory';
import { intercepterApi, servirJson, servirSansContenu } from '../fixtures';
import { attendreAngular } from '../vitrine/ouvrir';
import { hypotheseNumero, poserLHypothese, refaireLHypothese } from './repondre-aux-hypotheses';

const COMPTE = { casRefaits: 100, avant: 41, apres: 72 };

test.describe('MES · l’avant et l’après, du lecteur à l’administrateur', () => {
  test('un cas refait → un seul envoi, la question et deux oui ou non', async ({ page }) => {
    const envois: unknown[] = [];
    await intercepterApi(page, (route, chemin, methode) => {
      if (methode === 'POST')
        envois.push([chemin.split('/').slice(-2), route.request().postDataJSON()]);
      return servirSansContenu(route);
    });
    await page.goto('/formations/prompt-grand-public');
    await attendreAngular(page);
    await expect(hypotheseNumero(page, 0).locator('.hypothese__promesse')).toHaveCount(1);
    await poserLHypothese(page, 0, 0);
    await refaireLHypothese(page, 0, 0);

    const comptes = envois.filter((envoi) => JSON.stringify(envoi).includes('question'));
    expect(comptes).toEqual([[['prompt-grand-public', 'progres'], expect.anything()]]);
    expect(zCasRefaitRequestDto.strict().parse((comptes[0] as unknown[])[1])).toEqual({
      question: 'expert',
      avant: expect.any(Boolean),
      apres: expect.any(Boolean),
    });
  });

  for (const largeur of [375, 1280]) {
    test(`la page de l’administrateur à ${largeur} px → lue, détail ouvert, sans débord`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: largeur, height: 860 });
      await intercepterApi(page, (route, chemin) => {
        if (chemin.endsWith('/auth/refresh')) {
          return servirJson(
            route,
            zAuthResponseDto,
            buildAuthSession({ user: buildAuthUser({ roles: ['admin'] }) }),
          );
        }
        return chemin.endsWith('/ateliers/progres')
          ? servirJson(route, z.array(zProgresDUneFormationDto), [
              {
                formation: 'prompt-grand-public',
                ...COMPTE,
                hypotheses: [
                  { question: 'expert', ...COMPTE },
                  { question: 'tout-dire', casRefaits: 0 },
                ],
                atelier: { corrections: 12, premier: 75, refaire: 80 },
              },
              {
                formation: 'automatiser-avec-ia',
                casRefaits: 0,
                hypotheses: [],
                atelier: { corrections: 0 },
              },
            ])
          : servirSansContenu(route);
      });
      await page.goto('/profil');
      await page.getByRole('link', { name: 'Voir les progrès' }).click();

      await expect(page.locator('.progres__total')).toHaveText(
        '100 cas refaits · 41 % avant · 72 % après',
      );
      await page.getByText('Le détail par hypothèse').click();
      await expect(page.locator('.progres__hypotheses dd').first()).toBeVisible();
      await expect(page.getByText('Pas encore de réponse')).toHaveCount(2);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }
});
