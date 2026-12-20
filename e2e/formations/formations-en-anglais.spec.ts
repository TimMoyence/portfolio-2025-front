import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import ATELIERS_SERVIS from '../../contrat/ateliers-servis.gen.json';
import { baseAnglaise, exigerLaPorteSsr } from '../porte-ssr';

const PARTIES = [
  'By the end, you will know',
  'The real case',
  'Your turn',
  'Why it works',
  'The method to copy',
  'What this method does not do',
  'Sources',
];

const TITRES: Readonly<Record<keyof typeof ATELIERS_SERVIS, string>> = {
  'automatiser-avec-ia': 'Automate a task without losing control',
  'audit-seo-diy': 'Can people find your site?',
  'prouver-son-code-avec-une-ia': 'Make an AI prove its code',
};

const MOTS_FRANCAIS =
  /(?<![\p{L}’'-])(le|les|des|une|vous|est|pour|avec|dans|sur|que|qui|votre|sans|être|à)(?![\p{L}’'-])/giu;

const texteHorsCitationFrancaise = (page: Page): Promise<string> =>
  page.locator('article.formation').evaluate((article) => {
    const copie = article.cloneNode(true) as HTMLElement;
    copie.querySelectorAll('[lang="fr"]').forEach((citation) => citation.remove());
    return (copie.textContent ?? '').replace(/\s+/g, ' ');
  });

const nomDuCoursReference = async (page: Page): Promise<string | undefined> => {
  const blocs = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocs
    .flatMap((bloc): { '@type': string; name?: string }[] =>
      [JSON.parse(bloc) as { '@type': string; name?: string }].flat(),
    )
    .find((bloc) => bloc['@type'] === 'Course')?.name;
};

test.describe('FOR-4 · chaque formation se lit entière en anglais', () => {
  exigerLaPorteSsr({ anglaise: true });

  for (const [slug, { en }] of Object.entries(ATELIERS_SERVIS)) {
    test(`${slug} → titre, parties, atelier et corrigé en anglais`, async ({ page }) => {
      await page.goto(`${baseAnglaise}/en/formations/${slug}`);

      await expect(page.locator('h1')).toHaveText([TITRES[slug as keyof typeof TITRES]]);
      await expect(page.locator('.partie__nom')).toHaveText(PARTIES);
      expect(await nomDuCoursReference(page)).toBe(TITRES[slug as keyof typeof TITRES]);
      const texte = await texteHorsCitationFrancaise(page);
      expect(texte).toContain(en.consigne.replace(/\s+/g, ' '));
      expect(texte).toContain(en.corrige.replace(/\s+/g, ' '));
      expect(texte.match(MOTS_FRANCAIS) ?? []).toEqual([]);
    });
  }

  test('confidentialité → OpenAI et ce qui est gardé se lisent en anglais', async ({ page }) => {
    await page.goto(`${baseAnglaise}/en/privacy`);

    await expect(page.locator('#partage')).toContainText(
      'OpenAI receives the text you write in a course workshop',
    );
    await expect(page.locator('#collecte')).toContainText(
      'the course, the day, the language and the result for each criterion',
    );
  });

  test('audit-seo-diy → les chiffres s’écrivent à l’anglaise', async ({ page }) => {
    await page.goto(`${baseAnglaise}/en/formations/audit-seo-diy`);

    const cas = page.locator('.cas');
    await expect(cas).toContainText('2,930 impressions');
    await expect(cas).toContainText('10.7');
  });
});
