import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { baseAnglaise, exigerLaPorteSsr } from '../porte-ssr';

type Atelier = Record<'fr' | 'en', { readonly consigne: string; readonly corrige: string }>;

const ATELIERS = JSON.parse(readFileSync('contrat/ateliers-servis.gen.json', 'utf8')) as Readonly<
  Record<string, Atelier>
>;

const PARTIES = [
  'By the end, you will know',
  'The real case',
  'Your turn',
  'Why it works',
  'The method to copy',
  'What this method does not do',
  'Sources',
];

const TITRES: Readonly<Record<string, string>> = {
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

test.describe('FOR-4 · chaque formation se lit entière en anglais', () => {
  exigerLaPorteSsr({ anglaise: true });

  for (const [slug, titre] of Object.entries(TITRES)) {
    test(`${slug} → titre, parties, atelier et corrigé en anglais`, async ({ page }) => {
      await page.goto(`${baseAnglaise}/en/formations/${slug}`);

      await expect(page.locator('h1')).toHaveText([titre]);
      await expect(page.locator('.partie__nom')).toHaveText(PARTIES);
      const texte = await texteHorsCitationFrancaise(page);
      expect(texte).toContain(ATELIERS[slug]?.en.consigne.replace(/\s+/g, ' '));
      expect(texte).toContain(ATELIERS[slug]?.en.corrige.replace(/\s+/g, ' '));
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
