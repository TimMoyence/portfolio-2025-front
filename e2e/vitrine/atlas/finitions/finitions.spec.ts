import { expect, test, type Locator, type Page } from '@playwright/test';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { contrastesInsuffisants } from '../../../../src/testing/texte/contrastes-insuffisants';
import { NUIT } from '../../../palette/nuit';

import {
  ORDINATEUR,
  TELEPHONE,
  ouvrirALaTaille,
  ouvrirLeTiroirDeplie,
  sansAnimationNiContenu,
} from '../../ouvrir';

const videSousLeContenu = (carte: Locator): Promise<number> =>
  carte.evaluate((element) => {
    const bas = [...element.querySelectorAll('p, li')].map(
      (texte) => texte.getBoundingClientRect().bottom,
    );
    return Math.round(element.getBoundingClientRect().bottom - Math.max(...bas));
  });

const surtitresColles = (page: Page): Promise<readonly string[]> =>
  page.locator('main').evaluate((main) => {
    const titres = [...main.querySelectorAll('h1, h2')];
    return [...main.querySelectorAll('.kicker')].flatMap((surtitre) => {
      const titre = titres.find(
        (candidat) => surtitre.compareDocumentPosition(candidat) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      if (titre === undefined) return [];
      const ecart = titre.getBoundingClientRect().top - surtitre.getBoundingClientRect().bottom;
      return ecart < 14 ? [`${titre.textContent?.trim()} : ${Math.round(ecart)} px`] : [];
    });
  });

sansAnimationNiContenu();

for (const taille of [ORDINATEUR, TELEPHONE]) {
  test(`FIN-4 · aucun surtitre n est collé à son titre, à ${taille.width} px`, async ({ page }) => {
    for (const chemin of [
      '/',
      '/offer',
      '/projets',
      '/projets/atlanticbike',
      '/presentation',
      '/contact',
      '/growth-audit',
    ]) {
      await ouvrirALaTaille(page, chemin, taille);

      expect(await surtitresColles(page), chemin).toEqual([]);
    }
  });
}

for (const chemin of ['/', '/terms']) {
  test(`FIN-2 · le menu du téléphone s ouvre sur la nuit depuis ${chemin}`, async ({ page }) => {
    await ouvrirALaTaille(page, chemin, TELEPHONE);
    await ouvrirLeTiroirDeplie(page);
    const tiroir = page.locator('.asili-drawer');

    await expect(tiroir).toHaveCSS('background-color', NUIT);
    expect(await tiroir.evaluate(contrastesInsuffisants)).toEqual([]);
  });
}

for (const width of [1440, 1024, 768]) {
  test(`FIN-3 · les cartes du diagnostic s arrêtent avec leur contenu, à ${width} px`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/growth-audit', { width, height: 900 });

    for (const carte of ['etapes-du-diagnostic', 'points-du-diagnostic']) {
      expect(await videSousLeContenu(page.getByTestId(carte)), carte).toBeLessThanOrEqual(48);
    }
  });
}

test('FIN-5 · les numéros du Problème se lisent', async ({ page }) => {
  await ouvrirALaTaille(page, '/', ORDINATEUR);
  const { couleur, taille } = await page
    .locator('.probleme-liste li')
    .first()
    .evaluate((element) => {
      const { color, fontSize } = getComputedStyle(element, '::before');
      return { couleur: color, taille: parseFloat(fontSize) };
    });

  expect(taille).toBeGreaterThanOrEqual(15);
  expect(rapportDeContraste(couleur, NUIT)).toBeGreaterThanOrEqual(10);
});
