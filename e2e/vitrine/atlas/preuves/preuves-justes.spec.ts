import { expect, test } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrir, sansAnimationNiContenu } from '../../ouvrir';

const ADRESSE = 'mailto:contact@asilidesign.fr';

sansAnimationNiContenu();

test.describe('PRV-4 · une adresse au nom du studio', () => {
  for (const chemin of ['/fr/', '/fr/contact', '/en/', '/en/contact']) {
    test(`PRV-4 · ${chemin} : contact@asilidesign.fr, et plus aucune adresse Gmail`, async ({
      page,
      request,
    }) => {
      const anglaise = chemin.startsWith('/en');
      exigerLaPorteSsr({ anglaise });
      const adresse = `${anglaise ? baseAnglaise : baseSsr}${chemin}`;
      const html = await (await request.get(adresse)).text();
      await ouvrir(page, adresse);

      await expect(page.locator(`footer a[href="${ADRESSE}"]`)).toBeVisible();
      expect(html).not.toContain('@gmail.com');
    });
  }
});

test.describe('PRV-5 · rien n est promis qui ne soit montré', () => {
  for (const [langue, base, titre] of [
    ['fr', () => baseSsr, /^\s*Des projets\s*à regarder de près\.\s*$/],
    ['en', () => baseAnglaise, /^\s*Projects\s*worth a closer look\.\s*$/],
  ] as const) {
    test(`PRV-5 · ${langue} : le titre des réalisations invite à regarder`, async ({ page }) => {
      exigerLaPorteSsr({ anglaise: langue === 'en' });
      await ouvrir(page, `${base()}/${langue}/projets`);

      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre);
      await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
        'content',
        /preuves|proof/i,
      );
    });
  }

  for (const [slug, fr, en] of [
    [
      'gestion-de-chais',
      "L'outil est en production : chaque mouvement se retrouve lot par lot.",
      'The tool is in production: every movement can be traced batch by batch.',
    ],
    [
      'ifs-academy',
      'Le parcours est en production : vérifications, relances et récapitulatif partent sans intervention.',
      'The onboarding is in production: checks, reminders and the daily summary run on their own.',
    ],
    [
      'atlanticbike',
      "Le nouveau site est en ligne : la réservation s'y fait à toute heure, et les anciennes adresses mènent aux nouvelles pages.",
      'The new site is live: customers can book at any hour, and the old addresses lead to the new pages.',
    ],
    [
      'portail-eg',
      "Le portail réunit chaque dossier au même endroit et laisse à l'expert ce qui demande son jugement.",
      'The portal brings every file together in one place and leaves the accountant what calls for their judgement.',
    ],
    [
      'zenfirst-renta',
      "L'outil montre d'où vient chaque résultat, et le calcul peut évoluer sans tout reprendre.",
      'The tool shows where each result comes from, and the calculation can evolve without starting over.',
    ],
  ]) {
    for (const [langue, intertitre, phrase] of [
      ['fr', 'Aujourd’hui', fr],
      ['en', 'Today', en],
    ] as const) {
      test(`PRV-5 · ${slug}, ${langue} : la fiche dit ce qui est livré`, async ({ page }) => {
        exigerLaPorteSsr({ anglaise: langue === 'en' });
        await ouvrir(page, `${langue === 'en' ? baseAnglaise : baseSsr}/${langue}/projets/${slug}`);
        const partie = page.locator('.recit section').last();

        await expect(partie.getByRole('heading')).toHaveText(intertitre);
        await expect(partie.locator('p')).toHaveText(phrase);
      });
    }
  }
});
