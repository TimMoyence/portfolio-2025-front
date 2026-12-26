import { expect, test, type Page } from '@playwright/test';
import { atlas, ouvrirLeCiel } from '../accueil/atlas';
import { creer, fenetre, ouvrirLaFenetre } from '../visiteur/visiteur';
import { ouvrir, sansContenu } from '../../ouvrir';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const ouvrirLaPage = async (page: Page, chemin: string): Promise<void> => {
  await sansContenu(page);
  await ouvrir(page, chemin);
};

const boutonDuDiagnostic = (page: Page) =>
  page.getByRole('button', { name: 'Demander mon diagnostic', exact: true });

test.describe('JUR-2 · le bouton du diagnostic est prêt et dit ce qui manque', () => {
  for (const width of [320, 390, 1440]) {
    test(`JUR-2 · ${width} px : actif dès l arrivée, sur une ligne`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await ouvrirLaPage(page, '/growth-audit');

      await expect(boutonDuDiagnostic(page)).toBeEnabled();
      const { hauteur, ligne } = await boutonDuDiagnostic(page).evaluate((bouton) => ({
        hauteur: bouton.getBoundingClientRect().height,
        ligne: parseFloat(getComputedStyle(bouton).lineHeight),
      }));
      expect(hauteur).toBeLessThan(2 * ligne + 24);
      await expect(page.getByText('Analyse immédiate, relue par moi sous 24 h')).toBeVisible();
    });
  }

  test('JUR-2 · formulaire vide : les erreurs s affichent, le curseur va au premier champ', async ({
    page,
  }) => {
    const envois: string[] = [];
    page.on('request', (requete) => {
      if (requete.method() === 'POST') envois.push(requete.url());
    });
    await ouvrirLaPage(page, '/growth-audit');
    await boutonDuDiagnostic(page).click();

    await expect(page.locator('#websiteName')).toBeFocused();
    await expect(page.locator('form [appfielderrors]')).toHaveCount(2);
    expect(envois.filter((adresse) => adresse.includes('audit'))).toEqual([]);
  });

  test('JUR-2 · au téléphone, le premier champ à remplir est sous les yeux', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await ouvrirLaPage(page, '/growth-audit');
    await boutonDuDiagnostic(page).click();
    const premier = page.locator('main form [aria-invalid="true"]').first();

    await expect(premier).toBeFocused();
    await expect(premier).toBeInViewport({ ratio: 1 });
    const bas = await page
      .locator('nav.asili-nav')
      .evaluate((nav) => nav.getBoundingClientRect().bottom);
    expect((await premier.boundingBox())?.y).toBeGreaterThanOrEqual(bas);
  });

  test('JUR-2 · accord manquant : le curseur va à la case', async ({ page }) => {
    await ouvrirLaPage(page, '/growth-audit');
    await page.locator('#websiteName').fill('exemple.fr');
    await page.locator('#contactValue').fill('visiteur@exemple.fr');
    await boutonDuDiagnostic(page).click();

    await expect(page.locator('#rgpdConsent')).toBeFocused();
    await expect(page.locator('app-growth-audit [role="alert"]')).toBeVisible();
  });

  test('JUR-2 · accord coché, champ manquant : l alerte parle des champs, pas d une panne', async ({
    page,
  }) => {
    await ouvrirLaPage(page, '/growth-audit');
    await page.locator('#rgpdConsent').check();
    await page.locator('#contactValue').fill('abc');
    await page.locator('#websiteName').fill('exemple.fr');
    await boutonDuDiagnostic(page).click();

    await expect(page.locator('#contactValue')).toBeFocused();
    await expect(
      page.getByRole('alert').filter({ hasText: 'Merci de vérifier les champs en rouge.' }),
    ).toBeVisible();
    await expect(page.getByText('Réessayez dans un instant')).toHaveCount(0);
  });

  for (const { manque, accordAvant } of [
    { manque: 'l e-mail', accordAvant: true },
    { manque: 'l accord', accordAvant: false },
  ]) {
    test(`JUR-2 · ${manque} donné après un refus : le message part, la page ne bouge pas`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 480 });
      await ouvrirLaPage(page, '/growth-audit');
      const accord = page.locator('#rgpdConsent');
      const email = page.locator('#contactValue');
      await page.locator('#websiteName').fill('exemple.fr');
      await accord.setChecked(accordAvant);
      await email.fill(accordAvant ? 'visiteur@exemple' : 'visiteur@exemple.fr');
      if (accordAvant) await email.fill('visiteur');
      await boutonDuDiagnostic(page).click();
      const alerte = page.locator('app-growth-audit [role="alert"]').last();
      await expect(alerte).toContainText(accordAvant ? 'champs en rouge' : 'consentement');
      const defilement = () => page.evaluate(() => Math.round(scrollY));
      const avant = await defilement();
      await (accordAvant ? page.keyboard.type('@exemple.fr') : page.keyboard.press('Space'));

      await expect(page.locator('app-growth-audit [role="alert"]')).toHaveCount(0);
      expect(await defilement()).toBe(avant);
    });
  }
});

test.describe('JUR-3 · des mots simples et des titres soignés', () => {
  test('JUR-3 · contact et AtlanticBike se lisent sans jargon', async ({ page }) => {
    await ouvrirLaPage(page, '/contact');
    await expect(page.locator('main')).not.toContainText(/remote|Google Meet|au national/);

    await ouvrirLaPage(page, '/projets/atlanticbike');
    await expect(page.locator('main')).not.toContainText('côté serveur');
  });

  test('JUR-3 · aucun titre ne porte d apostrophe droite', async ({ page }) => {
    const droites: string[] = [];
    for (const chemin of [
      '/',
      '/projets',
      '/offer',
      '/presentation',
      '/contact',
      '/growth-audit',
      '/projets/musaium',
      '/reset-password',
      '/une-page-qui-n-existe-pas',
    ]) {
      await ouvrirLaPage(page, chemin);
      const titres = await page.locator('h1, h2, h3').allTextContents();
      droites.push(...titres.filter((titre) => titre.includes("'")).map((t) => t.trim()));
    }

    expect(droites).toEqual([]);
  });

  test('JUR-3 · « Newsletter » a le style des autres titres du pied de page', async ({ page }) => {
    await ouvrirLaPage(page, '/');
    const styleDe = (selecteur: string) =>
      page
        .locator(selecteur)
        .first()
        .evaluate((element) => {
          const { fontFamily, fontSize, textTransform, fontWeight } = getComputedStyle(element);
          return { fontFamily, fontSize, textTransform, fontWeight };
        });

    expect(await styleDe('footer app-newsletter-form h2')).toEqual(
      await styleDe('.asili-footer__heading'),
    );
  });
});

test.describe('JUR-4 · une constellation placée se partage et mène au contact', () => {
  test('JUR-4 · son lien se retrouve, et la suite est proposée', async ({ page }) => {
    await ouvrirLaFenetre(page);
    await creer(page, [3, 7, 12, 21], 'Le Voilier');
    const lien = await fenetre(page).getByLabel('Lien de votre constellation').inputValue();
    await expect(
      fenetre(page).getByRole('link', { name: 'Et si on lui donnait un site ?' }),
    ).toHaveAttribute('href', /\/contact\?besoin=creer/);
    await expect(page.getByRole('button', { name: /^Partager/ })).toHaveCount(0);
    await fenetre(page).getByRole('button', { name: 'La placer dans le ciel' }).click();

    await page.getByRole('button', { name: 'Partager Le Voilier' }).click();
    await expect(fenetre(page).getByLabel('Lien de votre constellation')).toHaveValue(lien);
    await expect(fenetre(page)).toContainText('Tracée le');
  });
});

test.describe('JUR-5 · l aperçu d un projet se lit d un coup d œil', () => {
  test.use({ viewport: { width: 1440, height: 813 } });

  test('JUR-5 · les autres constellations s effacent, puis reviennent', async ({ page }) => {
    await ouvrirLeCiel(page);
    const opacite = (nom: string) =>
      atlas(page)
        .getByRole('listitem')
        .filter({ hasText: nom })
        .evaluate((element) => Number(getComputedStyle(element).opacity));
    await atlas(page)
      .getByRole('link', { name: /^Musaium/ })
      .hover();

    await expect.poll(() => opacite('Morning-Brief')).toBeLessThanOrEqual(0.35);
    expect(await opacite('Musaium')).toBe(1);
    await page.mouse.move(20, 400);
    await expect.poll(() => opacite('Morning-Brief')).toBe(1);
  });

  test('JUR-5 · les vignettes sont là avant le premier survol', async ({ page }) => {
    const vignettes: string[] = [];
    page.on('response', (reponse) => {
      if (reponse.url().endsWith('/360.webp')) vignettes.push(new URL(reponse.url()).pathname);
    });
    await ouvrirLeCiel(page);
    await page.mouse.move(700, 300);

    await expect.poll(() => new Set(vignettes).size).toBe(13);
    expect(new Set(vignettes).size).toBe(13);
  });
});
