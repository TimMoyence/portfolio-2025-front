import { expect, test, type Page } from '@playwright/test';
import { rapportDeContraste } from '../../src/testing/rendu/contraste';
import { contrastesInsuffisants } from '../../src/testing/texte/contrastes-insuffisants';
import { ouvrirEcranEtudiantB2 } from '../fixtures';
import { sansContenu } from '../vitrine/ouvrir';
import { COURS, instantaneDe, ouvrirLeLivret } from '../impression/livret-imprime';
import { ouvrirEtParcourir } from '../vitrine/sondes-de-style';
import { BLANC_FROID } from './blanc-froid';
import { installerLePupitre, ouvrirLePupitre } from './pupitre';

const PAGES_A_CHAMPS = ['/contact', '/growth-audit', '/login', '/register', '/formations'];

type EcranDuSujet = ReturnType<typeof instantaneDe>['sujet']['ecrans'][number];

const ecranDe = (cours: string, type: string): EcranDuSujet => {
  const ecran = instantaneDe(cours).sujet.ecrans.find((candidat) => candidat.type === type);
  if (ecran === undefined) throw new Error(`${cours} ne sert pas de ${type}`);
  return ecran;
};

const questionnaireNumerique = (): object => {
  const { donnees, ...ecran } = ecranDe('b2-01', 'questionnaire');
  const { questions, ...cadre } = donnees as { questions: readonly { brique: string }[] };
  return {
    ...ecran,
    donnees: { ...cadre, questions: questions.filter(({ brique }) => brique === 'fp-numeric') },
  };
};

const rappelLibre = (): object => {
  const ecran = ecranDe('b2-01', 'fp-recall');
  return { ...ecran, donnees: { ...ecran.donnees, delaiMs: 60_000 } };
};

const CHAMPS_DE_COURS: Readonly<Record<string, object>> = {
  '.fp-numeric__champ': questionnaireNumerique(),
  '.fp-recall__champ': rappelLibre(),
  '.fp-pro__champ': ecranDe('b2-01', 'fp-pro'),
  '.fp-worked__champ': ecranDe('b2-01', 'fp-worked'),
  '.fp-challenge__champ': ecranDe('b2-01', 'fp-challenge'),
  '.fp-escape__champ': ecranDe('b2-01', 'fp-escape'),
  '.fp-cardsort__cible': ecranDe('b2-01', 'fp-cardsort'),
  '.fp-table-build__champ': ecranDe('b2-01', 'fp-table-build'),
  '.fp-table-build__choix': ecranDe('b2-03', 'fp-table-build'),
  '.fp-sheet__champ': ecranDe('b2-01', 'fp-sheet'),
};

const contoursFaibles = async (page: Page): Promise<readonly string[]> => {
  const champs = await page
    .locator(
      'textarea, select, input:not([readonly], [type="hidden"], [type="radio"], [type="checkbox"], [type="range"], .sr-only)',
    )
    .evaluateAll((elements) => {
      const parentDe = ({ parentElement, parentNode }: Element): Element | null =>
        parentNode instanceof ShadowRoot ? parentNode.host : parentElement;
      const fondOpaque = (element: Element | null): string => {
        if (element === null) return 'rgb(255, 255, 255)';
        const fond = getComputedStyle(element).backgroundColor;
        return fond.startsWith('rgb(') ? fond : fondOpaque(parentDe(element));
      };
      return elements
        .filter(
          (element) =>
            element.checkVisibility({ visibilityProperty: true }) &&
            element.getBoundingClientRect().right > 0,
        )
        .map((champ) => {
          const borde = parseFloat(getComputedStyle(champ).borderBottomWidth) > 0;
          const element = borde ? champ : (parentDe(champ) ?? champ);
          const { borderBottomColor, borderBottomWidth } = getComputedStyle(element);
          return {
            nom: champ.id || champ.getAttribute('class') || champ.tagName,
            contour: parseFloat(borderBottomWidth) > 0 ? borderBottomColor : 'rgba(0, 0, 0, 0)',
            fonds: [fondOpaque(element), fondOpaque(parentDe(element))],
          };
        });
    });
  if (champs.length === 0) return ['aucun champ mesuré'];
  const faibles = champs.flatMap(({ nom, contour, fonds }) => {
    const mesure = Math.min(...fonds.map((fond) => rapportDeContraste(contour, fond)));
    return mesure < 3 ? [`${nom} ${mesure.toFixed(2)}:1`] : [];
  });
  return [...new Set(faibles)];
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('PAL-5 · texte à 4,5:1 et contour de champ à 3:1 sur la palette froide', () => {
  for (const chemin of PAGES_A_CHAMPS) {
    test(`PAL-5 · ${chemin} : le contour de chaque champ tient 3:1`, async ({ page }) => {
      await sansContenu(page);
      await ouvrirEtParcourir(page, chemin);

      expect(await contoursFaibles(page)).toEqual([]);
    });
  }

  for (const cours of COURS) {
    test(`PAL-5 · ${cours} : chaque texte du livret se lit`, async ({ page }) => {
      await ouvrirLeLivret(page, cours, 'corrige');
      expect(await page.locator('.livret').evaluate(contrastesInsuffisants)).toEqual([]);

      await page.getByTestId('livret-vue-sujet').click();
      await page.waitForLoadState('networkidle');
      expect(await page.locator('.livret').evaluate(contrastesInsuffisants)).toEqual([]);
    });
  }

  for (const [champ, ecran] of Object.entries(CHAMPS_DE_COURS)) {
    test(`PAL-5 · ${champ}, écran d élève : texte et contour de champ de cours se lisent`, async ({
      page,
    }) => {
      await ouvrirEcranEtudiantB2(page, [ecran], 0);
      await expect(page.locator(champ).first()).toBeVisible();

      expect(await contoursFaibles(page)).toEqual([]);
      expect(await page.locator('main').evaluate(contrastesInsuffisants)).toEqual([]);
    });
  }

  test('PAL-5 · fp-sheet, une cellule à remplir contre un en-tête garde ses quatre côtés à 3:1', async ({
    page,
  }) => {
    await ouvrirEcranEtudiantB2(page, [ecranDe('b1-03', 'fp-sheet')], 0);
    await expect(page.locator('.fp-sheet__champ').first()).toBeVisible();

    const traits = await page
      .locator('.fp-sheet__entete, .fp-sheet__rang, .fp-sheet__cellule--saisie')
      .evaluateAll((cellules) =>
        cellules.map((cellule) => getComputedStyle(cellule).borderBottomColor),
      );

    expect(traits.length).toBeGreaterThan(0);
    for (const trait of new Set(traits)) {
      expect(rapportDeContraste(trait, BLANC_FROID)).toBeGreaterThanOrEqual(3);
    }
  });

  test('PAL-5 · au pupitre, l alerte sous le seuil se lit', async ({ page }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);
    const alerte = page.getByTestId('presentateur-question-alerte').first();
    await expect(alerte).toBeVisible();

    expect(await alerte.evaluate(contrastesInsuffisants)).toEqual([]);
  });
});
