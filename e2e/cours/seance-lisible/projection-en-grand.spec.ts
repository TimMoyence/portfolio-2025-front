import { expect, test, type Page } from '@playwright/test';
import { instantaneDe } from '../../impression/livret-imprime';
import { installerLePupitre, SESSION, SLUG } from '../../palette/pupitre';
import { mesurerLaToile, PART_LISIBLE, type ToileMesuree } from './toile-mesuree';

const PORTABLE = { width: 1512, height: 860 };

async function projeter(
  page: Page,
  cours: string,
  id: string,
  correction: Readonly<Record<string, number | boolean>> | null = null,
): Promise<ToileMesuree> {
  const { deroule } = instantaneDe(cours);
  const ecranCourant = deroule.ecrans.findIndex((ecran) => ecran.id === id);
  expect(ecranCourant, `${id} dans ${cours}`).toBeGreaterThanOrEqual(0);
  await page.setViewportSize(PORTABLE);
  await installerLePupitre(page, {
    deroule,
    votes: correction !== null,
    etat: { ecranCourant, ...(correction === null ? {} : { pilotage: { [id]: correction } }) },
  });
  await page.goto(`/cours/presenter/${SLUG}/scene/${SESSION}`);
  await expect(page.getByTestId('cours-contenu')).toBeVisible();
  await page.waitForLoadState('networkidle');
  return mesurerLaToile(page);
}

function attendreLisibleEtEntier(mesure: ToileMesuree): void {
  expect(mesure.coupes).toEqual([]);
  expect(mesure.texteCourant).toBeGreaterThanOrEqual(PART_LISIBLE);
}

test.describe('FMT-2 · lisible du fond de la salle', () => {
  test('la mission de B1-01 remplit la toile', async ({ page }) => {
    const mesure = await projeter(page, 'b1-01', 'B1-01-A1-05-MISSION');

    expect(mesure.texteCourant).toBeGreaterThanOrEqual(PART_LISIBLE);
    expect(mesure.largeur).toBeGreaterThan(0.7);
    expect(mesure.coupes).toEqual([]);
  });

  for (const [cours, id] of [
    ['b1-05', 'B1-05-A2-04-TABLES-DE-VERITE'],
    ['b1-05', 'B1-05-A4-06-EXERCICE'],
    ['b1-06', 'B1-06-A5-02-FICHE-MEMO'],
    ['b1-07', 'B1-07-A2-03-COURS'],
    ['b1-08', 'B1-08-A4-06-SUJET'],
    ['b1-09', 'B1-09-A2-02-GRAPHE-PAIEMENTS'],
    ['b1-09', 'B1-09-A4-06-SUJET'],
    ['b1-10', 'B1-10-A3-02-COURBE-SOMMET'],
    ['b1-11', 'B1-11-A2-02-COURBE-PENTE'],
    ['b1-12', 'B1-12-A2-02-PARTIE-B'],
    ['b1-12', 'B1-12-A2-03-PARTIE-B-ALGORITHME'],
    ['b2-08', 'B2-08-A1-02-DOSSIER'],
    ['b2-09', 'B2-09-A5-02-FICHE-MEMO'],
  ] as const) {
    test(`${id} se lit et tient en entier`, async ({ page }) => {
      attendreLisibleEtEntier(await projeter(page, cours, id));
    });
  }

  for (const id of [
    'B1-05-A2-06-EXERCICE',
    'B1-05-A4-06-EXERCICE',
    'B1-06-A2-05-EXERCICE',
    'B1-06-A4-07-CAS-NEUF',
    'B1-07-A3-05-EXERCICE',
    'B1-07-A4-05-EXERCICE',
    'B1-07-A4-07-CAS-NEUF',
    'B1-08-A4-05-EXERCICE',
    'B1-08-A4-08-PARTIE-2',
    'B1-10-A4-10-PARTIE-4',
    'B1-12-A2-01-PARTIE-A',
    'B1-12-A2-02-PARTIE-B',
    'B1-12-A2-03-PARTIE-B-ALGORITHME',
    'B2-08-A2-06-EXERCICE',
    'B2-08-A3-05-EXERCICE',
    'B2-09-A2-06-EXERCICE',
    'B2-09-A3-05-EXERCICE',
  ]) {
    test(`${id} corrigé se lit et tient en entier`, async ({ page }) => {
      attendreLisibleEtEntier(
        await projeter(page, id.slice(0, 5).toLowerCase(), id, { revele: true }),
      );
    });
  }

  for (const [id, correction] of [
    ['B1-06-A4-07-CAS-NEUF', { explicationsDevoilees: 2 }],
    ['B1-06-A4-08-PARTIE-2', { explicationsDevoilees: 2 }],
    ['B1-06-A4-09-PARTIE-3', { explicationsDevoilees: 1 }],
    ['B1-07-A4-07-CAS-NEUF', { explicationsDevoilees: 2 }],
    ['B1-07-A4-08-PARTIE-2', { explicationsDevoilees: 2 }],
    ['B1-08-A4-08-PARTIE-2', { explicationsDevoilees: 2 }],
    ['B1-08-A4-09-PARTIE-3', { explicationsDevoilees: 2 }],
    ['B1-09-A4-08-PARTIE-2', { explicationsDevoilees: 2 }],
    ['B1-12-A2-01-PARTIE-A', { explicationsDevoilees: 2 }],
    ['B1-12-A2-02-PARTIE-B', { explicationsDevoilees: 5 }],
    ['B2-08-A3-05-EXERCICE', { explicationsDevoilees: 2 }],
    ['B2-08-A3-07-CAS-NEUF', { explicationsDevoilees: 3 }],
    ['B2-08-A4-05-EXERCICE', { explicationsDevoilees: 2 }],
    ['B1-05-A3-07-TABLEUR', { revele: true, etayage: 2 }],
    ['B1-07-A3-05-EXERCICE', { revele: true, etayage: 2 }],
    ['B1-08-A4-05-EXERCICE', { revele: true, etayage: 2 }],
    ['B2-08-A4-06-TABLEUR', { revele: true, etayage: 2 }],
  ] as const) {
    test(`${id} corrigé par étapes se lit et tient en entier`, async ({ page }) => {
      attendreLisibleEtEntier(await projeter(page, id.slice(0, 5).toLowerCase(), id, correction));
    });
  }

  test('une feuille large d’un cours donné reste entière, réponses affichées', async ({ page }) => {
    const mesure = await projeter(page, 'b2-03', 'B2-03-A4-02-TABLEUR-CONTROLE', {
      revele: true,
      etayage: 2,
    });

    expect(mesure.coupes).toEqual([]);
  });

  test('un écran dense d’un cours donné reste entier', async ({ page }) => {
    const mesure = await projeter(page, 'b2-06', 'B2-06-A3-03-ILLUSTRATION-MODELES');

    expect(mesure.texteCourant).toBeGreaterThan(0);
    expect(mesure.coupes).toEqual([]);
  });
});
