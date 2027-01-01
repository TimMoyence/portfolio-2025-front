import { expect, type Page } from '@playwright/test';
import { test } from '../../../taille-du-texte/navigateur-regle';
import { lisible, textesDe } from '../../vitrine/lecture';
import { ouvrirTim, ouvrirTimEnAnglais } from './page-tim';

const FRISE = [
  {
    temps: 'Le terrain',
    jalons: [
      ['2012–17', 'Restauration, puis Leroy Merlin'],
      ['2015–20', 'BTS, puis master de management'],
      ['2017–23', 'Responsable de rayon chez Decathlon'],
    ],
  },
  {
    temps: 'La bascule',
    jalons: [
      ['2023', 'Le code, à l’école O’clock'],
      ['2024', 'Stage en IA chez Geev'],
      ['2024–25', 'Alternance chez beecoming, bachelor à l’EPSI'],
      ['2024–26', 'Formateur à l’Ipac'],
      ['2025', 'Certification en IA et data science'],
    ],
  },
  {
    temps: 'Les produits',
    jalons: [
      ['2023 →', 'Asili Design'],
      ['2025', 'Une base commune, et Musaium'],
      ['2026 →', 'Expert Gestion'],
    ],
  },
];

const friseLue = async (page: Page) => {
  const frise = [];
  for (const temps of await page.locator('.temps').all()) {
    const annees = await textesDe(temps.locator('.tl-year'));
    const titres = await textesDe(temps.locator('.parcours h4'));
    frise.push({
      temps: lisible(await temps.locator('h3').innerText()),
      jalons: annees.map((annee, rang) => [annee, titres[rang]]),
    });
  }
  return frise;
};

test('PAR-1 · onze jalons en trois temps, du terrain à Expert Gestion', async ({ page }) => {
  await ouvrirTim(page);

  expect(await friseLue(page)).toEqual(FRISE);
});

test('PAR-1 · ni chantier très actif, ni année de disponibilité périmée', async ({ page }) => {
  await ouvrirTim(page);
  const texte = lisible(await page.locator('main').innerText());

  expect(texte).toContain('Musaium');
  expect(texte).toContain('Ouvert aux nouveaux projets');
  expect(texte).not.toMatch(/chantier très actif|Nouveaux projets · 20/);
});

test('PAR-1 · la même frise se lit en anglais', async ({ page }) => {
  await ouvrirTimEnAnglais(page);
  const frise = await friseLue(page);

  expect(frise.map(({ temps }) => temps)).toEqual(['On the ground', 'The turn', 'The products']);
  expect(frise.map(({ jalons }) => jalons.map(([annee]) => annee))).toEqual(
    FRISE.map(({ jalons }) => jalons.map(([annee]) => annee)),
  );
  expect(frise[2].jalons[2][1]).toBe('Expert Gestion');
});

test('PAR-1 · en très gros texte, aucune année ne recouvre son titre', async ({ enTexteDe }) => {
  const recouverts = await enTexteDe(
    32,
    async (page) => {
      await ouvrirTim(page);
      return page.locator('.parcours li').evaluateAll((jalons) =>
        jalons.flatMap((jalon) => {
          const annee = document.createRange();
          annee.selectNodeContents(jalon.querySelector('.tl-year')!);
          const titre = jalon.querySelector('h4')!;
          const recouvrement =
            annee.getBoundingClientRect().right - titre.getBoundingClientRect().left;
          return recouvrement > 0 ? [`${titre.textContent} : ${Math.round(recouvrement)} px`] : [];
        }),
      );
    },
    { viewport: { width: 861, height: 800 } },
  );

  expect(recouverts).toEqual([]);
});
