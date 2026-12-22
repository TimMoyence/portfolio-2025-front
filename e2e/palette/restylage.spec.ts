import { expect, test } from '@playwright/test';
import { ouvrir, sansContenu } from '../vitrine/ouvrir';

const ELEMENTS = 8000;

const dureeDuStyle = ([elements, parGroupe]: readonly [number, number]): number => {
  const liste = document.createElement('div');
  liste.innerHTML = `<ul>${'<li></li>'.repeat(parGroupe)}</ul>`.repeat(elements / parGroupe);
  const durees = Array.from({ length: 5 }, () => {
    document.body.append(liste);
    const debut = performance.now();
    liste.getBoundingClientRect();
    const duree = performance.now() - debut;
    liste.remove();
    document.body.getBoundingClientRect();
    return duree;
  });
  return Math.min(...durees);
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('TET-3 · le style d une liste ne coûte pas plus cher quand ses éléments sont tous frères', async ({
  page,
}) => {
  await sansContenu(page);
  await ouvrir(page, '/');

  const groupes = await page.evaluate(dureeDuStyle, [ELEMENTS, 10] as const);
  const freres = await page.evaluate(dureeDuStyle, [ELEMENTS, ELEMENTS] as const);

  expect(freres / groupes).toBeLessThan(3);
});
