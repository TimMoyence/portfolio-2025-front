import { expect, test } from '@playwright/test';
import { baseAnglaise, baseSsr } from '../../../porte-ssr';
import { jalon, ouvrirTim } from './page-tim';

const PREUVES = [
  {
    titre: 'Alternance chez beecoming, bachelor à l’EPSI',
    projet: 'Gestion de chais',
    slug: 'gestion-de-chais',
  },
  { titre: 'Une base commune, et Musaium', projet: 'Musaium', slug: 'musaium' },
  { titre: 'Expert Gestion', projet: 'Portail-EG', slug: 'portail-eg' },
];

const SANS_FICHE = [
  'Le code, à l’école O’clock',
  'Stage en IA chez Geev',
  'Formateur à l’Ipac',
  'Asili Design',
];

test.beforeEach(({ page }) => ouvrirTim(page));

for (const { titre, projet, slug } of PREUVES) {
  test(`PAR-4 · ${titre} mène à la fiche ${projet}`, async ({ page }) => {
    const lien = jalon(page, titre).getByRole('link', { name: projet });

    await expect(lien).toHaveAttribute('href', new RegExp(`/projets/${slug}$`));
  });
}

test('PAR-4 · un jalon sans fiche ne porte aucun lien', async ({ page }) => {
  for (const titre of SANS_FICHE) {
    await expect(jalon(page, titre)).toHaveCount(1);
    await expect(jalon(page, titre).getByRole('link')).toHaveCount(0);
  }
});

for (const { langue, racine, reseau } of [
  { langue: 'français', racine: `${baseSsr}/fr`, reseau: /réseau national d.experts en gestion/ },
  {
    langue: 'anglais',
    racine: `${baseAnglaise}/en`,
    reseau: /national network of management experts/,
  },
]) {
  test(`PAR-4 · en ${langue}, la fiche Portail-EG nomme le même réseau que la frise`, async ({
    request,
  }) => {
    const reponse = await request.get(`${racine}/projets/portail-eg`);
    expect(reponse.status()).toBe(200);
    const page = await reponse.text();
    const fiche = page.slice(page.indexOf('<article'), page.indexOf('</article>'));

    expect(/<meta name="description" content="([^"]*)"/.exec(page)?.[1]).toMatch(reseau);
    expect(fiche).not.toMatch(/comptable|cabinet|accountan|accounting/i);
  });
}
