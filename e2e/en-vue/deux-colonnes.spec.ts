import { expect, test, type Locator, type Page } from '@playwright/test';
import { FORMATIONS_EN_LIGNE } from '../../src/app/core/config/formations/formations-en-ligne';
import {
  NIVEAUX_JOUES,
  hypotheseNumero,
  ouvrirLHypothese,
  poserLHypothese,
} from '../formations/repondre-aux-hypotheses';
import { surChaqueEtape, suivreVersLAtelier } from '../formations/etapes/ouvrir-l-etape';
import { ouvrirLaFormation } from '../vitrine/ouvrir';
import { attendreLaFinDuDefilement } from './dans-l-ecran';
import { faireCorriger } from './faire-corriger';

const QUATORZE_POUCES = { width: 1512, height: 900 };
const GOUTTIERE = 72;
const TEXTE_AU_PLUS = 44 * 16;

interface Boite {
  readonly gauche: number;
  readonly droite: number;
  readonly haut: number;
  readonly bas: number;
}

const boiteDe = (cible: Locator): Promise<Boite> =>
  cible.evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { gauche: left, droite: right, haut: top, bas: bottom };
  });

const basDeLEnTete = (page: Page): Promise<number> =>
  page.locator('.asili-nav').evaluate((nav) => nav.getBoundingClientRect().bottom);

const atelierDe = (page: Page): Locator => page.locator('app-atelier').first();

const boitesDeLHypothese = (
  hypothese: Locator,
): Promise<Record<'situation' | 'saisie' | 'resultat', Boite>> =>
  hypothese.evaluate((racine) => {
    const boite = (selecteur: string) => {
      const { left, right, top, bottom } =
        racine.querySelector(selecteur)?.getBoundingClientRect() ?? new DOMRect(NaN, NaN, NaN, NaN);
      return { gauche: left, droite: right, haut: top, bas: bottom };
    };
    return {
      situation: boite('p'),
      saisie: boite('.hypothese__saisie'),
      resultat: boite('.hypothese__resultat'),
    };
  });

async function uneColonne(atelier: Locator): Promise<void> {
  const grille = await boiteDe(atelier.locator('.atelier__grille'));
  const saisie = await boiteDe(atelier.locator('textarea'));
  expect(saisie.haut).toBeGreaterThanOrEqual(grille.bas);
}

test.describe('COL-1 · deux colonnes au 14 pouces, une sur téléphone', () => {
  test.describe('14 pouces', () => {
    test.use({ viewport: QUATORZE_POUCES });

    test('automatiser-avec-ia corrigé → consigne à gauche, saisie à droite, la consigne et la correction dans l’écran', async ({
      page,
    }) => {
      await faireCorriger(page, 'automatiser-avec-ia', 'corrigee');
      const atelier = atelierDe(page);
      await expect(atelier.locator('.avis__critere').first()).toBeVisible();
      await attendreLaFinDuDefilement(page);

      const consigne = await boiteDe(atelier.locator('.atelier__consigne'));
      const saisie = await boiteDe(atelier.locator('textarea'));
      const critere = await boiteDe(atelier.locator('.avis__critere').first());
      expect(consigne.droite).toBeLessThanOrEqual(saisie.gauche);
      expect(critere.gauche).toBeGreaterThanOrEqual(consigne.droite);
      expect(consigne.haut).toBeGreaterThanOrEqual(await basDeLEnTete(page));
      expect(consigne.bas).toBeLessThanOrEqual(QUATORZE_POUCES.height);
    });

    for (const slug of Object.keys(NIVEAUX_JOUES)) {
      test(`${slug}, hypothèse non posée → situation à gauche, options et « Je valide » à droite`, async ({
        page,
      }) => {
        await ouvrirLaFormation(page, slug);
        await ouvrirLHypothese(page, 0);
        const hypothese = hypotheseNumero(page, 0);

        const { situation, saisie } = await boitesDeLHypothese(hypothese);
        const bouton = await boiteDe(hypothese.locator('.hypothese__valider'));
        expect(situation.droite).toBeLessThanOrEqual(saisie.gauche);
        expect(bouton.gauche).toBeGreaterThanOrEqual(situation.droite);
      });

      test(`${slug}, hypothèse posée → verdict à droite, sous la saisie`, async ({ page }) => {
        await ouvrirLaFormation(page, slug);
        await poserLHypothese(page, 0, 0);
        const hypothese = hypotheseNumero(page, 0);
        await expect(hypothese.locator('.hypothese__resultat')).toBeVisible();

        const { situation, saisie, resultat } = await boitesDeLHypothese(hypothese);
        expect(resultat.gauche).toBeGreaterThanOrEqual(situation.droite);
        expect(resultat.haut).toBeGreaterThanOrEqual(saisie.bas);
      });
    }

    for (const { slug } of FORMATIONS_EN_LIGNE) {
      test(`${slug} → article large, chaque partie de texte avec son titre à gauche et son texte à droite`, async ({
        page,
      }) => {
        await ouvrirLaFormation(page, slug);

        const mesurer = () =>
          page.locator('article.formation').evaluate((article) => {
            const style = getComputedStyle(article);
            const cadre = article.getBoundingClientRect();
            const droiteUtile = cadre.right - parseFloat(style.paddingRight);
            const deTexte = [...article.querySelectorAll('.partie')].filter(
              (partie) => partie.checkVisibility() && partie.querySelector('app-atelier') === null,
            );
            return {
              largeur: droiteUtile - cadre.left - parseFloat(style.paddingLeft),
              droite: droiteUtile,
              parties: deTexte.map((partie) => {
                const titre = partie.querySelector(':scope > .partie__nom')!;
                const texte = [...partie.querySelectorAll(':scope > *, :scope > * > *')]
                  .filter((element) => element !== titre && !element.contains(titre))
                  .map((element) => element.getBoundingClientRect())
                  .filter(({ width }) => width > 0);
                return {
                  nom: titre.textContent!.trim(),
                  titreDroite: titre.getBoundingClientRect().right,
                  texteGauche: Math.min(...texte.map(({ left }) => left)),
                  texteDroite: Math.max(...texte.map(({ right }) => right)),
                };
              }),
            };
          });
        const mesures: Awaited<ReturnType<typeof mesurer>>[] = [];
        await surChaqueEtape(page, async () => {
          mesures.push(await mesurer());
        });
        const [{ largeur, droite }] = mesures;
        const parties = mesures.flatMap((mesure) => mesure.parties);

        expect(largeur).toBeGreaterThanOrEqual(0.85 * (QUATORZE_POUCES.width - 2 * GOUTTIERE));
        expect(parties.length).toBeGreaterThan(3);
        for (const partie of parties) {
          expect(partie.titreDroite, partie.nom).toBeLessThanOrEqual(partie.texteGauche);
          expect(partie.texteDroite - partie.texteGauche, partie.nom).toBeLessThanOrEqual(
            TEXTE_AU_PLUS,
          );
          expect(droite - partie.texteDroite, partie.nom).toBeLessThanOrEqual(2 * GOUTTIERE);
        }
      });
    }
  });

  test.describe('1 024 px', () => {
    test.use({ viewport: { width: 1024, height: 768 } });

    test('automatiser-avec-ia → deux colonnes', async ({ page }) => {
      await ouvrirLaFormation(page, 'automatiser-avec-ia');
      await suivreVersLAtelier(page);
      const atelier = atelierDe(page);

      const grille = await boiteDe(atelier.locator('.atelier__grille'));
      const saisie = await boiteDe(atelier.locator('textarea'));
      expect(grille.droite).toBeLessThanOrEqual(saisie.gauche);
    });
  });

  test.describe('1 023 px', () => {
    test.use({ viewport: { width: 1023, height: 768 } });

    test('automatiser-avec-ia → une colonne', async ({ page }) => {
      await ouvrirLaFormation(page, 'automatiser-avec-ia');
      await suivreVersLAtelier(page);

      await uneColonne(atelierDe(page));
    });
  });

  test.describe('téléphone', () => {
    test.use({ viewport: { width: 375, height: 664 } });

    for (const { slug } of FORMATIONS_EN_LIGNE) {
      test(`${slug} → une colonne, aucun défilement horizontal`, async ({ page }) => {
        await ouvrirLaFormation(page, slug);
        await suivreVersLAtelier(page);

        await uneColonne(atelierDe(page));
        expect(
          await page.evaluate(() => [
            document.documentElement.scrollWidth,
            document.documentElement.clientWidth,
          ]),
        ).toEqual([375, 375]);
      });
    }
  });
});
