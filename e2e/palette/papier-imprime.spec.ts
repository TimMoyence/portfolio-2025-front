import { expect, test, type Page } from '@playwright/test';
import { COURS, imprimerEnFenetreLarge, type Vue } from '../impression/livret-imprime';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { BLANC_FROID } from './blanc-froid';

const VUES: readonly Vue[] = ['sujet', 'corrige'];

const PAPIERS = [
  BLANC_FROID,
  'rgb(238, 243, 248)',
  'rgb(225, 233, 241)',
  'rgb(207, 218, 229)',
  'rgb(253, 240, 204)',
];

const aplatsDePapier = (page: Page): Promise<readonly string[]> =>
  page.locator('.livret').evaluate((livret, papiers) => {
    const descendants = (depart: ParentNode): Element[] =>
      [...depart.querySelectorAll('*')].flatMap((element) => [
        element,
        ...(element.shadowRoot === null ? [] : descendants(element.shadowRoot)),
      ]);
    const aplats = [livret, ...descendants(livret)].flatMap((element) =>
      [undefined, '::before', '::after'].flatMap((pseudo) => {
        const { backgroundColor, content } = getComputedStyle(element, pseudo);
        const dessine = pseudo === undefined || (content !== 'none' && content !== 'normal');
        const classe = element.getAttribute('class')?.split(' ')[0] ?? '';
        return dessine && papiers.includes(backgroundColor)
          ? [`${element.tagName.toLowerCase()}.${classe}${pseudo ?? ''} : ${backgroundColor}`]
          : [];
      }),
    );
    return [...new Set(aplats)];
  }, PAPIERS);

test.describe('PAL-4 · aucun livret n imprime une teinte de papier', () => {
  for (const cours of COURS) {
    for (const vue of VUES) {
      test(`PAL-4 · ${cours}, ${vue}`, async ({ page }) => {
        await imprimerEnFenetreLarge(page, cours, vue);
        await page.waitForLoadState('networkidle');

        expect(await aplatsDePapier(page)).toEqual([]);

        await page.emulateMedia({ media: 'screen' });
        await expect(page.locator('html')).toHaveCSS('background-color', BLANC_FROID);
      });
    }
  }

  for (const [nom, selecteur] of [
    ['la transcription d une vidéo', '.fp-story__video'],
    ['le badge du métier', '.fp-pro__metier'],
  ] as const) {
    test(`PAL-4 · ${nom} s imprime en encre sur papier blanc`, async ({ page }) => {
      await imprimerEnFenetreLarge(page, 'b2-01', 'corrige');
      const bloc = page.locator(selecteur).first();
      await expect(bloc).toBeAttached();

      await expect(bloc).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      expect(await bloc.evaluate(contrastesInsuffisants)).toEqual([]);
    });
  }
});
