import { expect, type Locator, type Page } from '@playwright/test';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';

export const FAMILLES = [
  ['Sites web', 3],
  ['Apps mobiles', 1],
  ['Sur-mesure', 5],
  ['Outils', 4],
];

export const JUILLET = '2027-07-15T21:00:00Z';
export const JANVIER = '2027-01-15T21:00:00Z';

export interface Cadre {
  readonly nom: string;
  readonly gauche: number;
  readonly haut: number;
  readonly droite: number;
  readonly bas: number;
}

export const atlas = (page: Page): Locator => page.locator('nav.atlas');

export const liensDeLAtlas = (page: Page): Locator => atlas(page).getByRole('link');

export const choix = (page: Page): Locator =>
  page.getByRole('group', { name: /^(Vue des réalisations|Projects view)$/ });

export const attendreLaVue = (page: Page, vue: 'ciel' | 'liste'): Promise<void> =>
  expect(atlas(page)).toHaveAttribute('data-vue', vue);

export async function ouvrirLeCiel(
  page: Page,
  { chemin = '/', instant = JUILLET }: { chemin?: string; instant?: string } = {},
): Promise<void> {
  await sansContenu(page);
  await page.clock.setFixedTime(new Date(instant));
  await ouvrir(page, chemin);
  await attendreAngular(page);
  await attendreLaVue(page, 'ciel');
  await page.evaluate(() => document.fonts.ready);
}

export const cadresDe = (cibles: Locator): Promise<readonly Cadre[]> =>
  cibles.evaluateAll((elements) =>
    elements.map((element) => {
      const etendue = document.createRange();
      etendue.selectNodeContents(element);
      const { left, top, right, bottom } = etendue.getBoundingClientRect();
      const nom = element.textContent?.trim() ?? '';
      return { nom, gauche: left, haut: top + scrollY, droite: right, bas: bottom + scrollY };
    }),
  );

export async function textesDuCiel(
  page: Page,
  { width, instant }: { width: number; instant: string },
  selecteur: string,
): Promise<readonly Cadre[]> {
  await page.setViewportSize({ width, height: 813 });
  await ouvrirLeCiel(page, { instant });
  return cadresDe(atlas(page).locator(selecteur));
}

export const superpositions = (cadres: readonly Cadre[]): readonly string[] =>
  cadres.flatMap((un, rang) =>
    cadres
      .slice(rang + 1)
      .filter(
        (autre) =>
          un.gauche < autre.droite &&
          autre.gauche < un.droite &&
          un.haut < autre.bas &&
          autre.haut < un.bas,
      )
      .map((autre) => `${un.nom} × ${autre.nom}`),
  );
