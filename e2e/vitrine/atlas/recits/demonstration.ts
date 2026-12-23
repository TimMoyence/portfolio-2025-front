import { expect, type Locator, type Page } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';

export type Langue = 'fr' | 'en';

export async function ouvrirLaFiche(
  page: Page,
  slug: string,
  langue: Langue = 'fr',
): Promise<void> {
  exigerLaPorteSsr({ anglaise: langue === 'en' });
  await sansContenu(page);
  await ouvrir(page, `${langue === 'en' ? baseAnglaise : baseSsr}/${langue}/projets/${slug}`);
  await attendreAngular(page);
}

export const demonstration = (page: Page): Locator => page.locator('section.demo');

export async function ouvrirLaDemo(page: Page, slug: string, langue: Langue = 'fr'): Promise<void> {
  await ouvrirLaFiche(page, slug, langue);
  await expect(demonstration(page)).toBeVisible();
}

export const resultat = (page: Page): Locator => demonstration(page).getByRole('status');

export const lireLeResultat = (page: Page): Promise<string | Record<string, string>> =>
  resultat(page).evaluate((element) => {
    const texte = (noeud: Element): string => (noeud.textContent ?? '').replace(/\s+/g, ' ').trim();
    const termes = [...element.querySelectorAll('dt')];
    return termes.length === 0
      ? texte(element)
      : Object.fromEntries(termes.map((dt) => [texte(dt), texte(dt.nextElementSibling!)]));
  });

export const leResultatEst =
  (page: Page, attendu: string | Readonly<Record<string, string>>) => async (): Promise<void> =>
    expect(await lireLeResultat(page)).toEqual(attendu);

export async function saisir(page: Page, valeurs: Readonly<Record<string, string>>): Promise<void> {
  for (const [nom, valeur] of Object.entries(valeurs)) {
    await demonstration(page).getByLabel(nom, { exact: true }).fill(valeur);
  }
}
