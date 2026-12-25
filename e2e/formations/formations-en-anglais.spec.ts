import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import ATELIERS_SERVIS from '../../contrat/ateliers-servis.gen.json';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../src/app/core/config/formations/formations-en-ligne';
import { baseAnglaise, exigerLaPorteSsr } from '../porte-ssr';
import {
  deciderDeChanger,
  NIVEAUX_JOUES,
  hypotheseNumero,
  ouvrirLHypothese,
  poserLHypothese,
  poserToutesLesHypotheses,
} from './repondre-aux-hypotheses';

const PARTIES = [
  'By the end, you will know',
  'Your turn',
  'The real case',
  'Why it works',
  'Try it again',
  'The method to copy',
  'What this method does not do',
  'Sources',
];

const PARTIES_D_UN_NIVEAU = [
  'By the end, you will know',
  'Your turn',
  'Try it again',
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
  'ia-contredit-ia-decideurs': 'When an AI contradicts an AI, before you decide',
  'ia-contredit-ia-developpeurs': 'When an AI contradicts an AI, in a code review',
};

const MOTS_FRANCAIS =
  /(?<![\p{L}’'-])(le|les|des|une|vous|est|pour|avec|dans|sur|que|qui|votre|sans|être|à)(?![\p{L}’'-])/giu;

const texteHorsCitationFrancaise = (page: Page): Promise<string> =>
  page.locator('article.formation').evaluate((article) => {
    const copie = article.cloneNode(true) as HTMLElement;
    copie.querySelectorAll('[lang="fr"]').forEach((citation) => citation.remove());
    return (copie.textContent ?? '').replace(/\s+/g, ' ');
  });

const ouvrirEnAnglais = (page: Page, slug: string) =>
  page.goto(`${baseAnglaise}/en/formations/${slug}`, { waitUntil: 'networkidle' });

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
    test(`${slug} → hypothèses, résultats, refus et bilan en anglais`, async ({ page }) => {
      await ouvrirEnAnglais(page, slug);
      const bilan = page.locator('.hypotheses__bilan');

      await expect(bilan).toHaveText(`0 hypotheses made out of ${total}`);
      await ouvrirLHypothese(page, 0);
      await page.locator('.hypothese').first().getByRole('button', { name: 'Submit' }).click();
      await expect(page.locator('.hypothese').first().getByRole('alert')).toHaveText(
        /before you submit\.$/,
      );

      await poserToutesLesHypotheses(page);

      await expect(bilan).toHaveText(new RegExp(`^\\s*${total} hypotheses made out of ${total}, `));
      expect((await texteHorsCitationFrancaise(page)).match(MOTS_FRANCAIS) ?? []).toEqual([]);
    });
  }

  test('deux hypothèses dont une démentie, une pratique changée → le bilan en anglais', async ({
    page,
  }) => {
    await ouvrirEnAnglais(page, 'prompt-grand-public');
    await poserLHypothese(page, 0, 0);
    await poserLHypothese(page, 2, 0);
    await deciderDeChanger(page, 0, 'I will change my habit');

    await expect(page.locator('.hypotheses__bilan')).toHaveText(
      '2 hypotheses made out of 6, 1 refuted. You are changing 1 practice: Playing the expert',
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

const chiffresEtMesures = (page: Page): Promise<{ chiffre: string; mesure: string }[]> =>
  page.locator('.hypothese__preuve').evaluateAll((preuves) =>
    preuves.map((preuve) => {
      const texte = (selecteur: string) =>
        (preuve.querySelector(selecteur)?.textContent ?? '').replace(/\s+/g, ' ').trim();
      return { chiffre: texte('.hypothese__chiffre'), mesure: texte('.hypothese__mesure') };
    }),
  );

test.describe('RES-3 · en anglais, chaque chiffre en grand est dans sa mesure', () => {
  exigerLaPorteSsr({ anglaise: true });

  for (const slug of Object.keys(NIVEAUX_JOUES)) {
    test(`${slug} → chaque hypothèse posée montre, par preuve, un chiffre écrit dans sa mesure anglaise`, async ({
      page,
    }) => {
      await ouvrirEnAnglais(page, slug);
      await poserToutesLesHypotheses(page);

      const preuves = await chiffresEtMesures(page);
      expect(preuves.length).toBeGreaterThan(4);
      for (const { chiffre, mesure } of preuves) {
        expect(chiffre).toMatch(/\d/);
        expect(mesure).toContain(chiffre);
      }
    });
  }

  test('prompt-grand-public, « Are you sure? » posé → 46% puis 63 correct answers', async ({
    page,
  }) => {
    await ouvrirEnAnglais(page, 'prompt-grand-public');
    await poserLHypothese(page, 2, 0);

    await expect(hypotheseNumero(page, 2).locator('.hypothese__chiffre')).toHaveText([
      '46%',
      '63 correct answers',
    ]);
  });
});
