import { expect, type Locator, type Page } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';

export const LE_VOILIER = '#constellation=1.03071221.TGUgVm9pbGllcg';
export const ILLISIBLE = 'Ce lien ne contient pas de constellation lisible.';

export const adresse = (fragment = ''): string => `${baseSsr}/fr${fragment}`;

export const lienNomme = (nom: string, trace = '030712'): string =>
  `#constellation=1.${trace}.${Buffer.from(nom).toString('base64url')}`;

export const fenetre = (page: Page): Locator => page.getByRole('dialog');

export const lanceur = (page: Page): Locator =>
  page.locator('main').getByRole('button', { name: /^(Dessiner la mienne|En faire une autre)$/ });

export const etoile = (page: Page, numero: number): Locator =>
  fenetre(page).getByRole('button', { name: `Étoile ${numero}`, exact: true });

export const champDuNom = (page: Page): Locator =>
  fenetre(page).getByLabel('Nom de votre constellation');

export const message = (page: Page): Locator => fenetre(page).getByRole('status');

export const dessin = (page: Page): Locator => fenetre(page).getByRole('img');

export const traits = (page: Page): Promise<string | null> =>
  fenetre(page).locator('svg path[data-traits]').getAttribute('d');

export async function arriver(page: Page, fragment = ''): Promise<void> {
  exigerLaPorteSsr();
  await sansContenu(page);
  await ouvrir(page, adresse(fragment));
  await attendreAngular(page);
}

export async function ouvrirLaFenetre(page: Page): Promise<void> {
  await arriver(page);
  await lanceur(page).click();
  await expect(fenetre(page)).toBeVisible();
}

export async function relier(page: Page, numeros: readonly number[]): Promise<void> {
  for (const numero of numeros) await etoile(page, numero).click();
}

export async function creer(page: Page, numeros: readonly number[], nom: string): Promise<void> {
  await relier(page, numeros);
  await champDuNom(page).fill(nom);
  await fenetre(page).getByRole('button', { name: 'Créer ma constellation' }).click();
}

export async function dessinerLeVoilier(page: Page): Promise<void> {
  await ouvrirLaFenetre(page);
  await creer(page, [3, 7, 12, 21], 'Le Voilier');
}

export const lienAffiche = (page: Page): Locator =>
  fenetre(page).getByLabel('Lien de votre constellation');

export const titreDuDessin = (page: Page, nom: string): Locator =>
  fenetre(page).getByRole('heading', { name: nom, exact: true });

export async function recevoirLeVoilier(page: Page): Promise<void> {
  await page.goto('about:blank');
  await arriver(page, LE_VOILIER);
  await expect(titreDuDessin(page, 'Le Voilier')).toBeFocused();
}
