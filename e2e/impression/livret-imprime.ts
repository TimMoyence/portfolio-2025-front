import { expect, type Page } from '@playwright/test';
import type {
  DerouleDuFil,
  SujetDuFil,
} from '../../src/app/core/adapters/formations/formations-fil';
import {
  zAuthResponseDto as sessionServie,
  zLivretResponseDto as livretServi,
  zUserResponseDto as utilisateurServi,
} from '../../contrat/zod.gen';
import { FILS_DES_COURS_SERVIS } from '../../src/testing/fixtures/fils-des-cours';
import { intercepterApi, servirJson, servirSansContenu, SESSION_FORMATEUR } from '../fixtures';

const INSTANTANES = new Map(
  FILS_DES_COURS_SERVIS.map(([code, fil]) => [code.toLowerCase(), fil as InstantaneDuCours]),
);

export const COURS = [...INSTANTANES.keys()];

export type Vue = 'sujet' | 'corrige';

export const FENETRE_LARGE = { width: 1600, height: 1400 } as const;

interface InstantaneDuCours {
  readonly sujet: SujetDuFil;
  readonly deroule: DerouleDuFil;
}

interface MiseEnPageImprimee {
  readonly largeur: number;
  readonly hauteurs: readonly number[];
}

export function instantaneDe(cours: string): InstantaneDuCours {
  const instantane = INSTANTANES.get(cours);
  if (instantane === undefined) {
    throw new Error(`${cours} n est pas un cours servi`);
  }
  return instantane;
}

export async function servirLeLivret(page: Page, cours: string): Promise<string> {
  const { sujet, deroule } = instantaneDe(cours);
  await intercepterApi(page, async (route, chemin) => {
    if (chemin.endsWith('/auth/refresh')) {
      await servirJson(route, sessionServie, SESSION_FORMATEUR);
    } else if (chemin.endsWith('/auth/me')) {
      await servirJson(route, utilisateurServi, SESSION_FORMATEUR.user);
    } else if (chemin.endsWith(`/formations/livrets/${sujet.id}`)) {
      await servirJson(route, livretServi, { version: 4, sujet, corrige: deroule });
    } else {
      await servirSansContenu(route);
    }
  });
  return sujet.id;
}

export async function ouvrirLeLivret(page: Page, cours: string, vue: Vue): Promise<void> {
  const slug = await servirLeLivret(page, cours);
  await page.goto(`/cours/presenter/${slug}/livret`);
  await page.getByTestId(`livret-vue-${vue}`).click();
  await expect(page.locator('[data-ecran]').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
}

export async function imprimerLeLivret(
  page: Page,
  slug: string,
  vue: Vue,
  fenetre: { readonly width: number; readonly height: number },
): Promise<void> {
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize(fenetre);
  await page.goto(`/cours/presenter/${slug}/livret`);
  await page.getByTestId(`livret-vue-${vue}`).click();
  await expect(page.locator('[data-ecran]').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
}

export async function imprimerEnFenetreLarge(page: Page, cours: string, vue: Vue): Promise<void> {
  const slug = await servirLeLivret(page, cours);
  await imprimerLeLivret(page, slug, vue, FENETRE_LARGE);
}

function miseEnPage(page: Page): Promise<MiseEnPageImprimee> {
  return page.locator('.livret').evaluate((livret) => ({
    largeur: Math.round(livret.getBoundingClientRect().width),
    hauteurs: [...livret.querySelectorAll('[data-ecran]')].map((ecran) =>
      Math.round(ecran.getBoundingClientRect().height),
    ),
  }));
}

const MESURES_EGALES_DE_SUITE = 3;

export async function miseEnPageStable(page: Page): Promise<MiseEnPageImprimee> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('.livret app-slide-activity')
        .evaluateAll((activites) =>
          activites.every((activite) => activite.getBoundingClientRect().height > 0),
        ),
    )
    .toBe(true);
  let precedente = await miseEnPage(page);
  let egalesDeSuite = 0;
  await expect
    .poll(
      async () => {
        const courante = await miseEnPage(page);
        egalesDeSuite =
          JSON.stringify(courante) === JSON.stringify(precedente) ? egalesDeSuite + 1 : 0;
        precedente = courante;
        return egalesDeSuite;
      },
      { intervals: [500] },
    )
    .toBe(MESURES_EGALES_DE_SUITE);
  return precedente;
}
