import { expect, test, type Locator } from '@playwright/test';
import { NIVEAUX_JOUES, pariNumero, poserLePari } from '../formations/jouer-les-paris';
import { attendreAngular, sansContenu } from '../vitrine/ouvrir';
import { ECRANS } from './bornes';

const SLUG = 'prompt-grand-public';

const ORDRE_DU_RESULTAT = [
  '.pari__issue',
  '.pari__votre',
  '.pari__releve',
  '.pari__effet',
  '.pari__preuves',
  '.pari__lecon',
  '.pari__decision',
];

const ORDRE_D_UNE_PREUVE = ['.pari__chiffre', 'details.pari__source', '.pari__mesure'];

const ordreDans = (racine: Locator, selecteurs: readonly string[]): Promise<string[]> =>
  racine.evaluate((element, liste) => {
    const descendants = [...element.querySelectorAll('*')];
    const presents = liste.flatMap((selecteur) => {
      const noeud = element.querySelector(selecteur);
      return noeud === null ? [] : [{ selecteur, rang: descendants.indexOf(noeud) }];
    });
    return presents.sort((a, b) => a.rang - b.rang).map(({ selecteur }) => selecteur);
  }, selecteurs);

const hauteurEtPlace = (pari: Locator): Promise<{ hauteur: number; place: number }> =>
  pari.evaluate((element) => {
    const haut = element.querySelector('.pari__issue')?.getBoundingClientRect().top ?? Number.NaN;
    const bas = element.querySelector('.pari__lecon')?.getBoundingClientRect().bottom ?? Number.NaN;
    const plafond = document.querySelector('.asili-nav')?.getBoundingClientRect().bottom ?? 0;
    return { hauteur: Math.round(bas - haut), place: Math.floor(innerHeight - plafond) };
  });

test.describe('RES-2 · le résultat tient dans un écran', () => {
  test.use({ viewport: ECRANS[0].viewport });

  for (let rang = 0; rang < NIVEAUX_JOUES[SLUG]; rang += 1) {
    test(`${SLUG}, pari ${rang + 1} posé à 375 × 664 avec chaque combinaison de ses réponses, bandeau parti → du verdict à la leçon sous l’en-tête, chiffres avant la leçon`, async ({
      page,
    }) => {
      await sansContenu(page);
      await page.goto(`/formations/${SLUG}`);
      await attendreAngular(page);
      await page.locator('.cookie-banner').getByRole('button').click();
      await expect(page.locator('.cookie-banner')).toBeHidden();
      const parQuestion = await Promise.all(
        (await pariNumero(page, rang).locator('fieldset').all()).map((question) =>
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
        await poserLePari(page, rang, reponses);
        const resultat = pariNumero(page, rang).locator('.pari__resultat');

        expect(await ordreDans(resultat, ORDRE_DU_RESULTAT)).toEqual(ORDRE_DU_RESULTAT);
        for (const preuve of await resultat.locator('.pari__preuve').all()) {
          expect(await ordreDans(preuve, ORDRE_D_UNE_PREUVE)).toEqual(ORDRE_D_UNE_PREUVE);
        }
        const { hauteur, place } = await hauteurEtPlace(pariNumero(page, rang));
        expect(hauteur, `réponses ${reponses.join(', ')}`).toBeLessThanOrEqual(place);
      }
    });
  }
});
