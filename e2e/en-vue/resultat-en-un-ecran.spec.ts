import { expect, test, type Locator } from '@playwright/test';
import {
  NIVEAUX_JOUES,
  hypotheseNumero,
  poserLHypothese,
} from '../formations/repondre-aux-hypotheses';
import { ouvrirLaFormation } from '../vitrine/ouvrir';
import { ECRANS } from './bornes';

const HYPOTHESES_JOUEES = Object.entries(NIVEAUX_JOUES).flatMap(([slug, total]) =>
  Array.from({ length: total }, (_, rang) => ({ slug, rang })),
);

const ORDRE_DU_RESULTAT = [
  '.hypothese__issue',
  '.hypothese__votre',
  '.hypothese__releve',
  '.hypothese__effet',
  '.hypothese__preuves',
  '.hypothese__lecon',
  '.hypothese__decision',
];

const ORDRE_D_UNE_PREUVE = [
  '.hypothese__chiffre',
  '.hypothese__sujet',
  '.schema',
  'details.hypothese__source',
  '.hypothese__mesure',
];

const ordreDans = (racine: Locator, selecteurs: readonly string[]): Promise<string[]> =>
  racine.evaluate((element, liste) => {
    const descendants = [...element.querySelectorAll('*')];
    const presents = liste.flatMap((selecteur) => {
      const noeud = element.querySelector(selecteur);
      return noeud === null ? [] : [{ selecteur, rang: descendants.indexOf(noeud) }];
    });
    return presents.sort((a, b) => a.rang - b.rang).map(({ selecteur }) => selecteur);
  }, selecteurs);

const hauteurEtPlace = (hypothese: Locator): Promise<{ hauteur: number; place: number }> =>
  hypothese.evaluate((element) => {
    const haut =
      element.querySelector('.hypothese__issue')?.getBoundingClientRect().top ?? Number.NaN;
    const bas =
      element.querySelector('.hypothese__lecon')?.getBoundingClientRect().bottom ?? Number.NaN;
    const plafond = document.querySelector('.asili-nav')?.getBoundingClientRect().bottom ?? 0;
    return { hauteur: Math.round(bas - haut), place: Math.floor(innerHeight - plafond) };
  });

test.describe('RES-2 · le résultat tient dans un écran', () => {
  test.use({ viewport: ECRANS[0].viewport });

  for (const { slug, rang } of HYPOTHESES_JOUEES) {
    test(`${slug}, hypothèse ${rang + 1} posée à 375 × 664 avec chaque combinaison de ses réponses, bandeau parti → du verdict à la leçon sous l’en-tête, chiffres avant la leçon`, async ({
      page,
    }) => {
      await ouvrirLaFormation(page, slug);
      await page.locator('.cookie-banner').getByRole('button').click();
      await expect(page.locator('.cookie-banner')).toBeHidden();
      const parQuestion = await Promise.all(
        (await hypotheseNumero(page, rang).locator('fieldset').all()).map((question) =>
          question.getByRole('radio').count(),
        ),
      );
      const combinaisons = parQuestion.reduce<number[][]>(
        (faites, total) =>
          faites.flatMap((debut) =>
            Array.from({ length: total }, (_, option) => [...debut, option]),
          ),
        [[]],
      );

      for (const reponses of combinaisons) {
        await page.reload({ waitUntil: 'networkidle' });
        await poserLHypothese(page, rang, reponses);
        const resultat = hypotheseNumero(page, rang).locator('.hypothese__resultat');

        expect(await ordreDans(resultat, ORDRE_DU_RESULTAT)).toEqual(ORDRE_DU_RESULTAT);
        for (const preuve of await resultat.locator('.hypothese__preuve').all()) {
          expect(await ordreDans(preuve, ORDRE_D_UNE_PREUVE)).toEqual(ORDRE_D_UNE_PREUVE);
        }
        const { hauteur, place } = await hauteurEtPlace(hypotheseNumero(page, rang));
        expect(hauteur, `réponses ${reponses.join(', ')}`).toBeLessThanOrEqual(place);
      }
    });
  }
});
