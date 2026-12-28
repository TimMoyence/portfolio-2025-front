import { expect, test } from '@playwright/test';
import { SLUGS_DES_REALISATIONS } from '../../../../src/testing/fixtures/slugs-des-realisations';
import { erreursDe } from '../../ouvrir';
import { demonstration, ouvrirLaDemo, ouvrirLaFiche, type Langue } from './demonstration';

const DEMONTREES = [
  'musaium',
  'gestion-de-chais',
  'maria-naumenko',
  'atlanticbike',
  'zenfirst-renta',
];
const OUTILS_TECHNIQUES =
  /angular|react|node|nest|postgres|typescript|javascript|python|docker|\bapi\b|\bsql\b|gpt|claude/i;

const MENTIONS: Readonly<Record<Langue, string>> = {
  fr: 'Démonstration, données fictives',
  en: 'Demonstration, fictional data',
};

test.describe('RCT-6 · données fictives annoncées', () => {
  for (const langue of ['fr', 'en'] as const) {
    for (const slug of DEMONTREES) {
      test(`RCT-6 · ${langue} · ${slug} : la mention précède les champs, sans nom d outil`, async ({
        page,
      }) => {
        const erreurs = erreursDe(page);
        await ouvrirLaDemo(page, slug, langue);
        const mention = demonstration(page).getByText(MENTIONS[langue], { exact: true });
        await expect(mention).toBeVisible();

        const avantLesChamps = await mention.evaluate((element) => {
          const champs = element.closest('section')!.querySelectorAll('input, button, select');
          return (
            champs.length > 0 &&
            [...champs].every(
              (champ) =>
                (element.compareDocumentPosition(champ) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
            )
          );
        });
        expect(avantLesChamps).toBe(true);
        await expect(demonstration(page)).not.toHaveText(OUTILS_TECHNIQUES);
        expect(erreurs).toEqual([]);
      });
    }
  }

  for (const slug of SLUGS_DES_REALISATIONS.filter((connu) => !DEMONTREES.includes(connu))) {
    test(`RCT-6 · ${slug} : aucune démonstration`, async ({ page }) => {
      await ouvrirLaFiche(page, slug);

      await expect(demonstration(page)).toHaveCount(0);
    });
  }

  test('RCT-6 · Slide-Shot renvoie à son code', async ({ page }) => {
    await ouvrirLaFiche(page, 'slide-shot');

    await expect(page.getByRole('link', { name: 'Voir le code' })).toBeVisible();
  });
});
