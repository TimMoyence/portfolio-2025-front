import { expect, test, type Locator, type Page } from '@playwright/test';
import { COURS_EN_SEANCE } from '../../../src/app/core/config/cours-en-seance';
import { FORMATIONS_EN_LIGNE } from '../../../src/app/core/config/formations/formations-en-ligne';
import { attendreAngular, sansContenu } from '../../vitrine/ouvrir';
import { ouvrirLEtape } from '../../formations/etapes/ouvrir-l-etape';
import { enLecture, exigerLaLectureClaire, lisible } from '../vitrine/lecture';

const gratuites = (pour: string): readonly string[] =>
  FORMATIONS_EN_LIGNE.filter((formation) => formation.public === pour).map(
    ({ slug }) => `/formations/${slug}`,
  );

const cours = (annee: string): readonly string[] =>
  COURS_EN_SEANCE.filter((slug) => slug.startsWith(annee)).map((slug) => `/formations/${slug}`);

const PUBLICS = [
  { titre: 'Grand public', liens: gratuites('grand-public'), nombre: 2 },
  { titre: 'Décideurs', liens: gratuites('decideurs'), nombre: 3 },
  { titre: 'Développeurs', liens: gratuites('developpeurs'), nombre: 3 },
];

const ANNEES = [
  { titre: 'BTS CG 1re année', liens: cours('b1-'), nombre: 12 },
  { titre: 'BTS CG 2e année', liens: cours('b2-'), nombre: 9 },
];

const sections = (page: Page): Locator => enLecture(page).locator('section[aria-labelledby]');

const rendues = (
  page: Page,
): Promise<readonly { readonly titre: string; readonly liens: readonly (string | null)[] }[]> =>
  sections(page).evaluateAll((trouvees) =>
    trouvees.map((section) => ({
      titre: (section.querySelector('h2')?.firstChild?.textContent ?? '').trim(),
      liens: [...section.querySelectorAll('.formation a')].map((lien) => lien.getAttribute('href')),
    })),
  );

const attendues = (
  groupes: typeof PUBLICS,
): readonly { readonly titre: string; readonly liens: readonly string[] }[] =>
  groupes.map(({ titre, liens }) => ({ titre, liens }));

const ouvrir = async (page: Page, chemin: string): Promise<void> => {
  await sansContenu(page);
  await page.goto(chemin);
  await attendreAngular(page);
};

test.describe('APP-1 · Apprendre réunit les formations et les cours', () => {
  test('APP-1 · huit formations par public, puis vingt et un cours', async ({ page }) => {
    await ouvrir(page, '/formations');
    await exigerLaLectureClaire(page);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Apprendre');
    expect([...PUBLICS, ...ANNEES].map(({ liens }) => liens.length)).toEqual(
      [...PUBLICS, ...ANNEES].map(({ nombre }) => nombre),
    );
    expect(await rendues(page)).toEqual(attendues([...PUBLICS, ...ANNEES]));
  });

  test('APP-1 · la durée se lit en grand, avant le nom de la formation', async ({ page }) => {
    await ouvrir(page, '/formations');
    const premiere = sections(page).first().locator('.formation').first();
    const duree = premiere.locator('.duree');

    await expect(duree).toHaveText(/^\s*25\s*min\s*$/);
    const [cadreDeLaDuree, cadreDuNom] = await Promise.all([
      duree.boundingBox(),
      premiere.locator('h3').boundingBox(),
    ]);
    expect(cadreDeLaDuree?.x ?? Infinity).toBeLessThan(cadreDuNom?.x ?? 0);
  });

  test('APP-1 · « Décideurs » ne garde que ses trois formations', async ({ page }) => {
    await ouvrir(page, '/formations');
    await page
      .getByRole('group', { name: 'Parcours' })
      .getByRole('button', { name: /^Décideurs/ })
      .click();

    await expect(page).toHaveURL(/\?public=decideurs$/);
    expect(await rendues(page)).toEqual(attendues([PUBLICS[1]]));
  });

  test('APP-1 · l’adresse d’un public ouvre ses formations', async ({ page }) => {
    await ouvrir(page, '/formations?public=decideurs');

    await expect(sections(page)).toHaveCount(1);
    expect(await rendues(page)).toEqual(attendues([PUBLICS[1]]));
  });

  test('APP-1 · une formation commencée se reprend à son étape', async ({ page }) => {
    await ouvrir(page, '/formations/automatiser-avec-ia');
    await ouvrirLEtape(page, 2);
    await page.goto('/formations');
    await attendreAngular(page);

    await expect(
      page.locator('.formation a[href="/formations/automatiser-avec-ia#etape-2"]'),
    ).toHaveText('Reprendre');
  });

  test('APP-1 · un cours se rejoint avec un code', async ({ page }) => {
    await ouvrir(page, '/formations');
    const liens = sections(page).nth(3).locator('.formation a');

    await expect(liens).toHaveCount(ANNEES[0].liens.length);
    expect((await liens.allTextContents()).map(lisible)).toEqual(
      ANNEES[0].liens.map(() => 'Rejoindre avec un code'),
    );
  });

  for (const { chemin, titre, groupes } of [
    { chemin: '/formations/digitale', titre: 'Formation digitale', groupes: PUBLICS },
    { chemin: '/formations/cours', titre: 'Formation cours', groupes: ANNEES },
  ]) {
    test(`APP-1 · ${chemin} ne mêle pas les deux familles`, async ({ page }) => {
      await ouvrir(page, chemin);

      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre);
      expect(await rendues(page)).toEqual(attendues(groupes));
    });
  }

  test('APP-1 · une recherche sans résultat se défait d’un geste', async ({ page }) => {
    await ouvrir(page, '/formations');
    await page.getByRole('searchbox', { name: 'Rechercher une formation' }).fill('zzz');
    await expect(sections(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Tout afficher' }).click();

    await expect(sections(page)).toHaveCount(5);
    expect(await rendues(page)).toEqual(attendues([...PUBLICS, ...ANNEES]));
  });
});
