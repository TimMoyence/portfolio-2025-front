import { expect, test } from '@playwright/test';

const ECART_AU_LIBELLE_SUIVANT = { min: 12, max: 16 };

for (const largeur of [1440, 1024]) {
  test(`VIT2-02 · /contact en ${largeur} px : les quatre champs d identité se suivent sans trou à côté du message`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/contact');
    const bas = async (id: string) => {
      const boite = await page.locator(`#${id}`).boundingBox();
      return boite ? Math.round(boite.y + boite.height) : Number.NaN;
    };
    const hautDuLibelle = async (id: string) =>
      Math.round((await page.locator(`label[for="${id}"]`).boundingBox())?.y ?? Number.NaN);
    const ecarts = [
      (await hautDuLibelle('email')) - (await bas('firstName')),
      (await hautDuLibelle('phone')) - (await bas('lastName')),
    ];

    expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(ECART_AU_LIBELLE_SUIVANT.min);
    expect(Math.max(...ecarts)).toBeLessThanOrEqual(ECART_AU_LIBELLE_SUIVANT.max);
  });
}
