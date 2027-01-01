import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { baseAnglaise, baseSsr } from '../../../porte-ssr';
import { lisible } from '../../vitrine/lecture';
import { ouvrirTim, ouvrirTimEnAnglais } from './page-tim';

const ENSEIGNE_A_L_EPSI = /(formateur|trainer)[^.<]{0,60}EPSI/i;

const LANGUES = [
  {
    nom: 'français',
    racine: `${baseSsr}/fr`,
    parcours: /six ans manager chez Decathlon, puis développeur et formateur/i,
  },
  {
    nom: 'anglais',
    racine: `${baseAnglaise}/en`,
    parcours: /six years as a manager at Decathlon, then developer and trainer/i,
  },
];

const servie = async (request: APIRequestContext, adresse: string): Promise<string> => {
  const reponse = await request.get(adresse);
  expect(reponse.status(), adresse).toBe(200);
  return (await reponse.text()).replaceAll('\\u00a0', ' ');
};

const contenuDe = (html: string, balise: RegExp): string =>
  [...html.matchAll(balise)].map(([, contenu]) => contenu).join('\n');

const DESCRIPTION = /<meta name="description" content="([^"]*)"/g;
const DONNEES = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g;

for (const { nom, racine, parcours } of LANGUES) {
  test(`PAR-2 · en ${nom}, Google lit développeur et formateur, sans l’EPSI`, async ({
    request,
  }) => {
    const accueil = await servie(request, `${racine}/`);
    const tim = await servie(request, `${racine}/presentation`);

    expect(contenuDe(tim, DESCRIPTION)).toMatch(parcours);
    expect(contenuDe(tim, DONNEES)).toMatch(parcours);
    for (const page of [accueil, tim]) expect(page).not.toMatch(ENSEIGNE_A_L_EPSI);
  });
}

const reperes = (page: Page): Promise<readonly (readonly string[])[]> =>
  page
    .getByTestId('reperes')
    .locator('> div')
    .evaluateAll((lignes) =>
      lignes.map((ligne) => [...ligne.children].map((element) => element.textContent!.trim())),
    );

test('PAR-2 · les repères datent l’Ipac et ouvrent aux nouveaux projets', async ({ page }) => {
  await ouvrirTim(page);
  const lus = await reperes(page);

  expect(lus).toHaveLength(5);
  expect(lus).toContainEqual(['Aussi', 'Formateur · Ipac, 2024–2026']);
  expect(lus).toContainEqual(['Disponibilité', 'Ouvert aux nouveaux projets']);
});

test('PAR-2 · les mêmes repères en anglais', async ({ page }) => {
  await ouvrirTimEnAnglais(page);
  const valeurs = (await reperes(page)).map(([, valeur]) => valeur);

  expect(valeurs).toHaveLength(5);
  expect(valeurs).toContain('Trainer · Ipac, 2024–2026');
  expect(valeurs).toContain('Open to new projects');
});

test('PAR-2 · l’accueil présente Tim développeur et formateur', async ({ page }) => {
  await page.goto('/');
  const tim = lisible(await page.locator('[aria-labelledby="tim-titre"]').innerText());

  expect(tim).toContain('Six ans manager chez Decathlon, puis développeur et formateur.');
  expect(tim).not.toContain('EPSI');
});
