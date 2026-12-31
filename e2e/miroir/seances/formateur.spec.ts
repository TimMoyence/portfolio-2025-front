import { expect, test } from '@playwright/test';
import { zAuthResponseDto } from '../../../contrat/zod.gen';
import { mesurerLaToile } from '../../cours/seance-lisible/toile-mesuree';
import {
  intercepterApi,
  MOCK_SESSION,
  servirJson,
  servirRefus,
  servirSansContenu,
} from '../../fixtures';
import { ouvrirLeLivret } from '../../impression/livret-imprime';
import { installerLePupitre, ouvrirLePupitre, SESSION, SLUG } from '../../palette/pupitre';
import { auxDeuxTailles } from '../formations/deux-tailles';
import { exigerSansTroisD, modulesDeLaTroisD, observerLaScene } from '../lieu/scene';
import { exigerLaSeanceClaire } from './seance-claire';

const COMMANDES = [
  'presentateur-code',
  'presentateur-precedent',
  'presentateur-suivant',
  'presentateur-rythme',
  'presentateur-plein-ecran',
  'presentateur-livret',
  'presentateur-projeter-resultats',
  'presentateur-cloturer',
];

auxDeuxTailles('SEA-2 · le formateur', () => {
  test('SEA-2 · le pupitre garde ses commandes sur papier', async ({ page }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);
    for (const commande of COMMANDES) {
      await expect(page.getByTestId(commande), commande).toBeVisible();
    }

    await exigerLaSeanceClaire(page);
  });

  test('SEA-2 · la projection tient entière dans la toile', async ({ page }) => {
    await installerLePupitre(page);
    await page.goto(`/cours/presenter/${SLUG}/scene/${SESSION}`);
    await expect(page.getByTestId('cours-contenu')).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect((await mesurerLaToile(page)).coupes).toEqual([]);
    await exigerLaSeanceClaire(page);
  });

  test('SEA-2 · la synthèse et le livret à l’écran sont sur papier', async ({ page }) => {
    await installerLePupitre(page);
    await page.goto(`/cours/seance/${SESSION}/synthese`);
    await expect(page.getByRole('heading', { name: 'Synthèse de la séance' })).toBeVisible();
    await exigerLaSeanceClaire(page);

    await ouvrirLeLivret(page, 'b2-01', 'corrige');
    await exigerLaSeanceClaire(page);
  });
});

for (const [ecran, chemin] of [
  ['le pupitre', `?seance=${SESSION}`],
  ['la projection', `/scene/${SESSION}`],
  ['le livret', '/livret'],
] as const) {
  test(`SEA-2 · ${ecran} ne charge jamais la 3D`, async ({ page }) => {
    await observerLaScene(page);
    await installerLePupitre(page);
    await page.goto('about:blank');
    const modules = modulesDeLaTroisD(page);
    await page.goto(`/cours/presenter/${SLUG}${chemin}`);
    await expect(page.locator('main').first()).toBeVisible();

    await exigerSansTroisD(page, modules);
  });
}

test('SEA-2 · le pupitre renvoie un visiteur à la connexion', async ({ page }) => {
  await intercepterApi(page, (route) =>
    servirRefus(route, 401, { status: 401, code: 'REFRESH_ABSENT' }),
  );
  await page.goto(`/cours/presenter/${SLUG}`);

  await expect(page).toHaveURL(/\/login\?returnUrl=.*presenter/);
  await expect(page.locator('.cours-presentateur')).toHaveCount(0);
});

test('SEA-2 · le pupitre renvoie un compte sans rôle formateur au contact', async ({ page }) => {
  await intercepterApi(page, (route, chemin) =>
    chemin.endsWith('/auth/refresh')
      ? servirJson(route, zAuthResponseDto, MOCK_SESSION)
      : servirSansContenu(route),
  );
  await page.goto(`/cours/presenter/${SLUG}`);

  await expect(page).toHaveURL('/contact?reason=access&app=teacher');
  await expect(page.locator('.cours-presentateur')).toHaveCount(0);
});
