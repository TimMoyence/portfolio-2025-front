import { expect, test, type Page } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../../vitrine/ouvrir';
import { laisserPasser } from '../../lieu/scene';
import {
  allerALaRonde,
  amenerMusaiumAuMilieu,
  apres,
  avant,
  liens,
  ouvrirLaRonde,
  ronde,
  slugAuMilieu,
} from './file';

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

const exigerLaFiche = async (page: Page, slug: string): Promise<void> => {
  await expect(page).toHaveURL(new RegExp(`/projets/${slug}$`));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(h1(page)).toBeFocused();
};

const lienVers = (page: Page, slug: string) => ronde(page).locator(`a[href$="/projets/${slug}"]`);

const viser = async (page: Page, slug: string): Promise<void> => {
  const { x, y, width, height } = (await lienVers(page, slug).locator('.cadre').boundingBox())!;
  const { width: largeur } = page.viewportSize()!;
  await page.mouse.move(Math.min(largeur - 8, Math.max(8, x + width / 2)), y + height / 2);
};

test.use({ viewport: ORDINATEUR });

test('CAR-2 · les deux boutons amènent le voisin au milieu', async ({ page }) => {
  await amenerMusaiumAuMilieu(page);
  await avant(page).click();
  await expect.poll(() => slugAuMilieu(page)).toBe('maria-naumenko');

  await expect(lienVers(page, 'maria-naumenko').locator('.nom')).toBeVisible();
});

for (const { bouton, fin, presses } of [
  { bouton: apres, fin: 'outillage-claude', presses: 9 },
  { bouton: avant, fin: 'fourmizzz-suite', presses: 2 },
]) {
  test(`CAR-2 · au bout de la file (${fin}), le bouton s’éteint et garde le focus`, async ({
    page,
  }) => {
    await ouvrirLaRonde(page, 'atlanticbike');
    await bouton(page).focus();
    for (let presse = 0; presse < presses + 2; presse += 1) await page.keyboard.press('Enter');
    await expect.poll(() => slugAuMilieu(page)).toBe(fin);

    await expect(bouton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(bouton(page)).toBeFocused();
    const autre = bouton === apres ? avant : apres;
    await expect(autre(page)).toHaveAttribute('aria-disabled', 'false');
  });
}

test('CAR-2 · au clavier, chaque projet vient au milieu, son contour visible', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await liens(page).first().focus();
  for (let rang = 0; rang < 12; rang += 1) {
    const lien = liens(page).nth(rang);
    await expect(lien).toBeFocused();
    const slug = (await lien.getAttribute('href'))!.split('/').at(-1)!;
    await expect.poll(() => slugAuMilieu(page)).toBe(slug);
    await expect(lien.locator('.nom')).toBeVisible();
    await expect(lien.locator('.cadre')).toHaveCSS('outline-style', 'solid');
    await expect(lien.locator('.cadre')).toBeInViewport();
    await page.keyboard.press('Tab');
  }
});

test('CAR-2 · Entrée ouvre la fiche en haut, titre annoncé', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await lienVers(page, 'musaium').focus();
  await page.keyboard.press('Enter');

  await exigerLaFiche(page, 'musaium');
  await expect(h1(page)).toHaveText('Musaium');
});

test('CAR-2 · un clic sur un écran voisin ouvre sa fiche, sans faire glisser la file avant', async ({
  page,
}) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await expect.poll(() => slugAuMilieu(page)).toBe('maria-naumenko');
  await viser(page, 'musaium');
  await page.mouse.down();
  await laisserPasser(page, 600);
  expect(await slugAuMilieu(page)).toBe('maria-naumenko');
  await page.mouse.up();

  await exigerLaFiche(page, 'musaium');
  await expect(h1(page)).toHaveText('Musaium');
});

for (const geste of ['clic', 'Entrée'] as const) {
  test(`CAR-2 · ${geste} sur la fiche ouverte : retour en haut, titre annoncé`, async ({
    page,
  }) => {
    await ouvrirLaRonde(page, 'atlanticbike');
    if (geste === 'clic') {
      await viser(page, 'atlanticbike');
      await page.mouse.down();
      await page.mouse.up();
    } else {
      await lienVers(page, 'atlanticbike').focus();
      await page.keyboard.press('Enter');
    }

    await exigerLaFiche(page, 'atlanticbike');
    await expect(h1(page)).toHaveText('AtlanticBike');
  });
}

test('CAR-2 · par l’historique, le focus ne bouge pas', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await viser(page, 'musaium');
  await page.mouse.down();
  await page.mouse.up();
  await exigerLaFiche(page, 'musaium');
  await page.goBack();
  await expect(h1(page)).toHaveText('AtlanticBike');

  await expect(h1(page)).not.toBeFocused();
  await allerALaRonde(page);
  await expect.poll(() => slugAuMilieu(page)).toBe('maria-naumenko');
});

test.describe('au doigt', () => {
  test.use({ viewport: TELEPHONE, hasTouch: true });

  test('CAR-2 · un glissement du doigt amène un autre projet au milieu', async ({ page }) => {
    await ouvrirLaRonde(page, 'atlanticbike');
    const { y, height } = (await lienVers(page, 'maria-naumenko').locator('.cadre').boundingBox())!;
    const doigt = await page.context().newCDPSession(page);
    const poser = (type: 'touchStart' | 'touchMove', x: number) =>
      doigt.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y: y + height / 2 }] });
    await poser('touchStart', 300);
    for (let x = 290; x >= 100; x -= 10) await poser('touchMove', x);
    await laisserPasser(page, 300);
    await poser('touchMove', 100);
    await doigt.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await expect.poll(() => slugAuMilieu(page)).toBe('musaium');
    await expect(lienVers(page, 'musaium').locator('.nom')).toBeVisible();
  });
});

for (const touche of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
  test(`CAR-2 · un clic avec ${touche} sur la fiche ouverte reste au navigateur`, async ({
    page,
  }) => {
    await ouvrirLaRonde(page, 'atlanticbike');
    const detourne = await lienVers(page, 'atlanticbike').evaluate((lien, modificateur) => {
      let garde = true;
      addEventListener(
        'click',
        (clic) => {
          garde = clic.defaultPrevented;
          clic.preventDefault();
        },
        { once: true },
      );
      lien.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, [modificateur]: true }),
      );
      return garde;
    }, touche);

    expect(detourne).toBe(false);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });
}

test('CAR-2 · à rebours du clavier, chaque projet vient au milieu', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await avant(page).focus();
  for (const rang of [11, 10, 9]) {
    await page.keyboard.press('Shift+Tab');
    const lien = liens(page).nth(rang);
    await expect(lien).toBeFocused();
    const slug = (await lien.getAttribute('href'))!.split('/').at(-1)!;
    await expect.poll(() => slugAuMilieu(page)).toBe(slug);
  }
});

test('CAR-2 · un focus sur le projet du milieu ne retient pas la file', async ({ page }) => {
  await ouvrirLaRonde(page, 'atlanticbike');
  await expect.poll(() => slugAuMilieu(page)).toBe('maria-naumenko');
  await lienVers(page, 'maria-naumenko').focus();
  await ronde(page)
    .getByRole('list')
    .evaluate((file) => {
      const [premier, second] = [...file.children].map((lien) => lien.getBoundingClientRect().left);
      file.scrollBy({ left: second - premier, behavior: 'instant' });
    });
  await expect.poll(() => slugAuMilieu(page)).toBe('musaium');
  await apres(page).click();

  await expect(ronde(page).locator('.milieu a')).toHaveAttribute(
    'href',
    /\/projets\/gestion-de-chais$/,
  );
});
