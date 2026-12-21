import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import ATELIERS_SERVIS from '../../contrat/ateliers-servis.gen.json';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../src/app/core/config/formations-en-ligne';
import { baseAnglaise, exigerLaPorteSsr } from '../porte-ssr';
import { deciderDeChanger, NIVEAUX_JOUES, poserLePari, poserTousLesParis } from './jouer-les-paris';

const PARTIES = [
  'By the end, you will know',
  'The real case',
  'Your turn',
  'Why it works',
  'The method to copy',
  'What this method does not do',
  'Sources',
];

const PARTIES_D_UN_NIVEAU = [
  'By the end, you will know',
  'Place your bets',
  'Your turn',
  'The method to copy',
  'What this method does not do',
  'Sources',
];

const TITRES: Readonly<Record<SlugDeFormation, string>> = {
  'automatiser-avec-ia': 'Automate a task without losing control',
  'audit-seo-diy': 'Can people find your site?',
  'prouver-son-code-avec-une-ia': 'Make an AI prove its code',
  'prompt-grand-public': 'What really works in a prompt, day to day',
  'prompt-decideurs': 'What really works in a prompt, when you decide',
  'prompt-developpeurs': 'What really works in a prompt, with a coding agent',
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

test.describe('FOR-4 · ANG-1 · chaque formation se lit entière en anglais', () => {
  exigerLaPorteSsr({ anglaise: true });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    const { en } = ATELIERS_SERVIS[slug];
    test(`${slug} → titre, parties, atelier et corrigé en anglais`, async ({ page }) => {
      await page.goto(`${baseAnglaise}/en/formations/${slug}`);

      await expect(page.locator('h1')).toHaveText([TITRES[slug]]);
      await expect(page.locator('.partie__nom')).toHaveText(
        slug in NIVEAUX_JOUES ? PARTIES_D_UN_NIVEAU : PARTIES,
      );
      expect(await nomDuCoursReference(page)).toBe(TITRES[slug]);
      const texte = await texteHorsCitationFrancaise(page);
      expect(texte).toContain(en.consigne.replace(/\s+/g, ' '));
      expect(texte).toContain(en.corrige.replace(/\s+/g, ' '));
      expect(texte.match(MOTS_FRANCAIS) ?? []).toEqual([]);
    });
  }

  for (const [slug, total] of Object.entries(NIVEAUX_JOUES)) {
    test(`${slug} → paris, résultats, refus et bilan en anglais`, async ({ page }) => {
      await page.goto(`${baseAnglaise}/en/formations/${slug}`, { waitUntil: 'networkidle' });
      const bilan = page.locator('.paris__bilan');

      await expect(bilan).toHaveText(`0 bets placed out of ${total}`);
      await page.locator('.pari').first().getByRole('button', { name: 'Place my bet' }).click();
      await expect(page.locator('.pari').first().getByRole('alert')).toHaveText(
        /before you bet\.$/,
      );

      await poserTousLesParis(page);

      await expect(bilan).toHaveText(new RegExp(`^\\s*${total} bets placed out of ${total}, `));
      expect((await texteHorsCitationFrancaise(page)).match(MOTS_FRANCAIS) ?? []).toEqual([]);
    });
  }

  test('deux paris dont un démenti, une pratique changée → le bilan en anglais', async ({
    page,
  }) => {
    await page.goto(`${baseAnglaise}/en/formations/prompt-grand-public`, {
      waitUntil: 'networkidle',
    });
    await poserLePari(page, 0, 0);
    await poserLePari(page, 2, 0);
    await deciderDeChanger(page, 0, 'I will change my habit');

    await expect(page.locator('.paris__bilan')).toHaveText(
      '2 bets placed out of 6, 1 disproved. You are changing 1 practice: Playing the expert',
    );
  });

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
