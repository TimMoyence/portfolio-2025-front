import { expect, test, type Locator, type Page } from '@playwright/test';
import { rapportDeContraste } from '../../../../src/testing/rendu/contraste';
import { baseAnglaise, exigerLaPorteSsr } from '../../../porte-ssr';
import { ORDINATEUR, ouvrirALaTaille, sansAnimationNiContenu, TELEPHONE } from '../../ouvrir';
import { boutonDuSon } from '../son/son';

const NUIT_DES_CARTES = 'rgb(14, 20, 27)';

const boite = async (cible: Locator) => (await cible.boundingBox())!;

const ecartsAuxLibelles = (page: Page): Promise<number[]> =>
  page
    .locator('main form')
    .first()
    .evaluate((formulaire) =>
      [...formulaire.querySelectorAll<HTMLInputElement>('[id]:is(input, select, textarea)')]
        .filter(({ type, id }) => !['radio', 'checkbox'].includes(type) && id !== 'website')
        .map((champ) => {
          const libelle = formulaire.querySelector(`label[for="${champ.id}"]`)!;
          return champ.getBoundingClientRect().top - libelle.getBoundingClientRect().bottom;
        }),
    );

const exigerLesLibellesAuDessus = async (page: Page, nombre: number): Promise<void> => {
  const ecarts = await ecartsAuxLibelles(page);

  expect(ecarts).toHaveLength(nombre);
  expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...ecarts)).toBeLessThanOrEqual(12);
};

const premierMotDeLaLegende = (page: Page): Promise<number> =>
  page.locator('.atlas__legende').evaluate((legende) => {
    const etendue = document.createRange();
    etendue.selectNodeContents(legende);
    return Math.min(...[...etendue.getClientRects()].map(({ left }) => left));
  });

const petitsTextes = (page: Page): Promise<string[]> =>
  page.locator('main').evaluate((main) => {
    const textes = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const petits: string[] = [];
    while (textes.nextNode()) {
      const { parentElement, textContent } = textes.currentNode;
      if (
        parentElement?.checkVisibility() &&
        textContent?.trim() &&
        parentElement.closest('[aria-hidden="true"]') === null &&
        parseFloat(getComputedStyle(parentElement).fontSize) < 12
      ) {
        petits.push(textContent.trim());
      }
    }
    return petits;
  });

sansAnimationNiContenu();

for (const taille of [ORDINATEUR, TELEPHONE]) {
  test.describe(`${taille.width} px`, () => {
    test('FOR-1 · chaque libellé du contact est au-dessus de son champ, vide ou rempli', async ({
      page,
    }) => {
      await ouvrirALaTaille(page, '/contact', taille);
      await exigerLesLibellesAuDessus(page, 6);
      await page.locator('#firstName').fill('Camille');
      await page.locator('#message').fill('Un site pour mon atelier.');
      await exigerLesLibellesAuDessus(page, 6);

      await expect(page.locator('label[for="firstName"]')).toBeVisible();
    });

    test('FOR-1 · une erreur affichée ne détache aucun libellé de son champ', async ({ page }) => {
      await ouvrirALaTaille(page, '/contact', taille);
      await page.locator('main form button[type="submit"]').click();
      await expect(page.locator('#firstName-erreur')).toBeVisible();
      await expect(page.locator('#message-erreur')).toBeVisible();
      await exigerLesLibellesAuDessus(page, 6);
    });

    test('FOR-1 · chaque libellé du diagnostic est au-dessus de son champ', async ({ page }) => {
      await ouvrirALaTaille(page, '/growth-audit', taille);
      await exigerLesLibellesAuDessus(page, 2);

      await expect(page.locator('label[for="websiteName"]')).toBeVisible();
    });

    test('FOR-3 · e-mail ou téléphone : deux pastilles, la choisie se voit', async ({ page }) => {
      await ouvrirALaTaille(page, '/growth-audit', taille);
      const pastille = (nom: string) => page.locator('main form fieldset').getByText(nom);
      const choisir = async (nom: string) => {
        await pastille(nom).evaluate((element) => element.scrollIntoView({ block: 'center' }));
        const { x, y, width, height } = await boite(pastille(nom));
        expect(height).toBeGreaterThanOrEqual(44);
        await page.mouse.click(x + width / 2, y + height / 2);
      };
      const fonds = () =>
        Promise.all(
          ['Email', 'Téléphone'].map((nom) =>
            pastille(nom).evaluate((element) => getComputedStyle(element).backgroundColor),
          ),
        );
      const [choisi, autre] = await fonds();
      expect(choisi).not.toBe(autre);

      for (const [nom, type, attendus] of [
        ['Email', 'email', [choisi, autre]],
        ['Téléphone', 'tel', [autre, choisi]],
        ['Téléphone', 'tel', [autre, choisi]],
        ['Email', 'email', [choisi, autre]],
      ] as const) {
        await choisir(nom);
        await expect(page.locator('#contactValue')).toHaveAttribute('type', type);
        await expect.poll(fonds).toEqual(attendus);
      }
    });
  });
}

test('FOR-3 · au clavier : la bascule a un nom et la barre d espace la change', async ({
  page,
}) => {
  await ouvrirALaTaille(page, '/growth-audit', ORDINATEUR);
  const bascule = page.getByRole('checkbox', { name: 'Téléphone', exact: true });
  await bascule.focus();
  await page.keyboard.press('Space');

  await expect(bascule).toBeChecked();
  await expect(page.locator('#contactValue')).toHaveAttribute('type', 'tel');
});

test('FOR-3 · au clavier : le contour du choix se voit à 3:1 au moins', async ({ page }) => {
  await ouvrirALaTaille(page, '/growth-audit', ORDINATEUR);
  await page.locator('#websiteName').focus();
  await page.keyboard.press('Tab');
  const groupe = page.locator('main form fieldset > div');
  await expect(groupe.getByRole('checkbox')).toBeFocused();
  await expect(groupe).toHaveCSS('outline-style', 'solid');
  const contour = await groupe.evaluate((element) => getComputedStyle(element).outlineColor);

  expect(rapportDeContraste(contour, NUIT_DES_CARTES)).toBeGreaterThanOrEqual(3);
});

for (const anglaise of [false, true]) {
  const racine = anglaise ? `${baseAnglaise}/en` : '';
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
  ]) {
    test(`FOR-3 · ${anglaise ? 'en anglais' : 'en français'}, ${width} × ${height} : le premier champ du diagnostic se voit sans défiler`, async ({
      page,
    }) => {
      if (anglaise) exigerLaPorteSsr({ anglaise });
      await ouvrirALaTaille(page, `${racine}/growth-audit`, {
        width,
        height,
      });
      const champ = await boite(page.locator('#websiteName'));
      const titre = await boite(page.locator('h1'));

      expect(champ.y + champ.height).toBeLessThanOrEqual(
        (await boite(page.locator('.cookie-banner'))).y,
      );
      expect(champ.x).toBeGreaterThanOrEqual(titre.x + titre.width);
    });
  }
}

for (const police of [24, 32]) {
  for (const width of [390, 768, 1024]) {
    test(`FOR-3 · texte à ${police} px, écran de ${width} px : chaque choix tient dans sa pastille`, async ({
      page,
    }) => {
      await ouvrirALaTaille(page, '/growth-audit', { width, height: 900 });
      await page.addStyleTag({ content: `html { font-size: ${police}px }` });
      await page.getByRole('checkbox', { name: 'Téléphone', exact: true }).check();
      const debords = await page.locator('main form fieldset > div > span').evaluateAll((choix) =>
        choix.map((element) => {
          const boites = [...element.childNodes]
            .filter(
              ({ nodeType, textContent }) => nodeType !== Node.COMMENT_NODE && textContent?.trim(),
            )
            .map((noeud) => {
              const etendue = document.createRange();
              etendue.selectNodeContents(noeud);
              return etendue.getBoundingClientRect();
            });
          const largeur = boites.reduce((somme, boite) => somme + boite.width, 0);
          const occupee =
            Math.max(...boites.map(({ right }) => right)) -
            Math.min(...boites.map(({ left }) => left));
          return Math.max(largeur - occupee, occupee - element.clientWidth);
        }),
      );

      expect(debords).toHaveLength(2);
      expect(Math.max(...debords)).toBeLessThanOrEqual(0.5);
    });
  }
}

for (const [rendu, media] of [
  ['couleurs forcées', { forcedColors: 'active' }],
  ['impression', { media: 'print' }],
] as const) {
  test(`FOR-3 · ${rendu} : le choix se distingue sans sa couleur`, async ({ page }) => {
    await ouvrirALaTaille(page, '/growth-audit', ORDINATEUR);
    await page.emulateMedia(media);
    const traits = await page
      .locator('main form fieldset > div > span')
      .evaluateAll((choix) => choix.map((element) => getComputedStyle(element).textDecorationLine));

    expect(traits).toEqual(['underline', 'none']);
  });
}

test('FOR-3 · le titre à côté du formulaire se sélectionne à la souris', async ({ page }) => {
  await ouvrirALaTaille(page, '/growth-audit', ORDINATEUR);
  const { x, y } = await boite(page.locator('h1'));
  await page.mouse.dblclick(x + 40, y + 40);

  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe('Diagnostic');
});

test.describe('FOR-2 · les conditions se lisent avant d être acceptées', () => {
  test('FOR-2 · le lien ouvre les conditions sans perdre la saisie ni cocher la case', async ({
    page,
    context,
  }) => {
    await ouvrirALaTaille(page, '/contact', ORDINATEUR);
    await page.locator('#firstName').fill('Camille');
    const ouverte = context.waitForEvent('page');
    await page.locator('main form').getByRole('link', { name: 'conditions' }).click();

    await expect(await ouverte).toHaveURL(/\/terms$/);
    await expect(page.locator('#firstName')).toHaveValue('Camille');
    await expect(page.locator('input[name="terms"]')).not.toBeChecked();
    await page
      .getByText('J’accepte les')
      .or(page.getByText("J'accepte les"))
      .click({
        position: { x: 4, y: 8 },
      });
    await expect(page.locator('input[name="terms"]')).toBeChecked();
  });

  test('FOR-2 · en anglais aussi', async ({ page }) => {
    exigerLaPorteSsr({ anglaise: true });
    await ouvrirALaTaille(page, `${baseAnglaise}/en/contact`, ORDINATEUR);

    await expect(
      page.locator('main form').getByRole('link', { name: 'terms and conditions' }),
    ).toHaveAttribute('href', '/en/terms');
  });
});

test('FOR-4 · au téléphone, un bouton de contact au milieu de l accueil', async ({ page }) => {
  await ouvrirALaTaille(page, '/', TELEPHONE);
  const appels = page.locator('main a.btn-teal[href$="/contact?besoin=creer"]');
  await expect(appels).toHaveCount(3);
  const plan = await boite(page.locator('app-socle-et-elan'));
  const projets = await boite(page.locator('.projects-section'));
  const { y, height } = await boite(appels.nth(1));

  expect(height).toBeGreaterThanOrEqual(44);
  expect(y).toBeGreaterThan(plan.y + plan.height / 2);
  expect(y + height).toBeLessThan(projets.y + 1);
});

for (const width of [1440, 1024]) {
  test(`FOR-5 · ${width} px : le bouton du son dit ce qu il fait`, async ({ page }) => {
    await ouvrirALaTaille(page, '/', { width, height: 800 });
    const bouton = boutonDuSon(page);
    await expect(bouton.getByText('Activer le son')).toBeVisible();
    const son = await boite(bouton);
    const surtitre = await boite(page.locator('.hero .kicker'));

    expect(son.x).toBeGreaterThanOrEqual(surtitre.x + surtitre.width);
    expect(son.x + son.width).toBeLessThanOrEqual(width);
    expect(await premierMotDeLaLegende(page)).toBeGreaterThanOrEqual(son.x + son.width + 12);
    await bouton.click();
    await expect(bouton.getByText('Couper le son')).toBeVisible();
  });
}

test('FOR-5 · en anglais à 1024 px, le bouton ne touche pas la légende du ciel', async ({
  page,
}) => {
  exigerLaPorteSsr({ anglaise: true });
  await ouvrirALaTaille(page, `${baseAnglaise}/en`, { width: 1024, height: 768 });
  const son = await boite(boutonDuSon(page, /sound/i));

  expect(await premierMotDeLaLegende(page)).toBeGreaterThanOrEqual(son.x + son.width + 12);
});

for (const taille of [ORDINATEUR, TELEPHONE]) {
  test(`FOR-6 · ${taille.width} px : le titre d une carte passe avant ses étiquettes`, async ({
    page,
  }) => {
    await ouvrirALaTaille(page, '/projets', taille);
    const carte = page.locator('.proj').first();
    const titre = carte.locator('h3');
    const tailleDe = (cible: Locator) =>
      cible.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

    expect(await tailleDe(titre)).toBeGreaterThanOrEqual(28);
    expect(await tailleDe(carte.locator('.proj-body p'))).toBeGreaterThanOrEqual(16);
    expect((await boite(titre)).y).toBeLessThan((await boite(carte.locator('.tag').first())).y);
  });

  test(`FOR-6 · ${taille.width} px : aucun texte sous 12 px`, async ({ page }) => {
    for (const chemin of ['/', '/projets', '/offer', '/presentation', '/contact']) {
      await ouvrirALaTaille(page, chemin, taille);

      expect(await petitsTextes(page), chemin).toEqual([]);
    }
  });
}

test('FOR-6 · le texte secondaire de la nuit garde 70 % de blanc au moins', async ({ page }) => {
  await ouvrirALaTaille(page, '/projets', ORDINATEUR);
  const couleur = await page
    .locator('.proj-body p')
    .first()
    .evaluate((element) => getComputedStyle(element).color);

  expect(parseFloat(couleur.split(',')[3] ?? '1')).toBeGreaterThanOrEqual(0.7);
});
