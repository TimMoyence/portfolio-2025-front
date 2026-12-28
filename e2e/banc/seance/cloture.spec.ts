import { expect, test } from '@playwright/test';
import type { RapportSeance } from '../../../src/app/core/ports/formations.port';
import {
  avancerLePupitre,
  cloturerDepuisLePupitre,
  coursReleve,
  optionsDuPoste,
  ouvrirLePupitre,
  posteDansSonNavigateur,
  premierVote,
  surLEcran,
  voterDepuisLePoste,
} from '../contexte';

const POSTES = 3;

const PREMIER_RANG = 50;

test.describe('Banc — clôture et synthèse', () => {
  test('le pupitre mène la séance de bout en bout et la synthèse reflète les réponses', async ({
    browser,
    page,
    request,
  }) => {
    const releve = await coursReleve(request);
    const { total } = releve;
    const vote = premierVote(releve);
    const seance = await ouvrirLePupitre(page);
    expect(seance.sessionId).not.toBe('');

    const postes = [];
    for (let rang = 0; rang < POSTES; rang += 1) {
      postes.push(await posteDansSonNavigateur(browser, seance, PREMIER_RANG + rang));
    }
    for (const poste of postes) {
      await expect(poste.getByTestId('etudiant-attente')).toBeVisible();
    }

    await page.getByTestId('presentateur-demarrer').click();
    await avancerLePupitre(page, 0, vote.rang, total);

    for (const poste of postes) {
      await surLEcran(poste, vote.rang, total);
      await expect(optionsDuPoste(poste).first()).toBeVisible();
      await voterDepuisLePoste(poste, vote);
    }
    await expect(page.getByTestId('presentateur-participants-nombre')).toHaveText(String(POSTES));

    const rapport = page.waitForResponse((reponse) => reponse.url().endsWith('/results'));
    await cloturerDepuisLePupitre(page, seance, postes);
    const { bilan } = (await (await rapport).json()) as RapportSeance;

    await expect(page.getByTestId('synthese-ligne')).toHaveCount(POSTES);
    expect(bilan.lignes.map(({ questionId }) => questionId)).toEqual([vote.activiteId]);
    await page.getByTestId('synthese-detail').locator('summary').click();
    const synthese = page.locator('.cours-synthese');
    await expect(synthese).toContainText(bilan.lignes[0].enonce);
    await expect(synthese).toContainText(bilan.lignes[0].reussite);
    await expect(synthese).not.toContainText(vote.activiteId);

    await Promise.all(postes.map((poste) => poste.context().close()));
  });
});
