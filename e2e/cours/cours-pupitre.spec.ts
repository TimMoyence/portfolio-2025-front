import { expect, test } from '@playwright/test';
import {
  ECRAN,
  ENONCE_PROBLEME,
  installerLePupitre,
  ouvrirLePupitre,
  PARTICIPANT,
  SESSION,
} from '../palette/pupitre';

const NOTE = 'Relancer Léa sur la base de départ.';

test.describe('pupitre du formateur (QA-10, QA-11)', () => {
  test('G05 · annote l’écran sans groupe de suivi, relit l’annotation et exporte le bilan', async ({
    page,
  }) => {
    const journal = await installerLePupitre(page);
    await ouvrirLePupitre(page);

    await page.getByTestId('activite-participants-afficher').click();
    const ligne = page.locator(`[data-participant="${PARTICIPANT}"]`);
    await expect(ligne).toContainText('Léa Dubois');
    await expect(page.locator('[data-testid^="groupe-"]')).toHaveCount(0);
    await expect(ligne.getByTestId('participant-groupe')).toHaveCount(0);

    await page.getByTestId('annotation-note').fill(NOTE);
    await expect(page.getByTestId('annotation-etat')).toHaveAttribute('data-etat', 'enregistre');

    await page.getByTestId('presentateur-suivant').click();
    await expect(page.getByTestId('annotation-note')).toHaveValue('');
    await page.getByTestId('presentateur-precedent').click();
    await expect(page.getByTestId('annotation-note')).toHaveValue(NOTE);

    const telechargement = page.waitForEvent('download');
    await page.getByTestId('panneau-exporter-bilan').click();
    const fichier = await telechargement;

    expect(fichier.suggestedFilename()).toBe(`bilan-seance-${SESSION}.json`);
    await expect(page.getByTestId('panneau-export-echec')).toHaveCount(0);
    expect(journal.annotations()).toEqual([{ screenId: ECRAN.id, note: NOTE }]);
    expect(journal.bilansExportes()).toBe(1);
  });

  test('affiche les statistiques du pupitre, les questions problématiques et la règle de notation', async ({
    page,
  }) => {
    await installerLePupitre(page);
    await ouvrirLePupitre(page);

    const statistiques = page.getByTestId('presentateur-statistiques');
    await expect(statistiques).not.toContainText(/Moyenne|Médiane|Dispersion/);
    await expect(statistiques).toContainText(/92\s*%/);
    await expect(statistiques).toContainText(/64\s*%/);
    await expect(statistiques).toContainText(ENONCE_PROBLEME);

    const notationHelp = page.getByTestId('presentateur-notation-help');
    await notationHelp.hover();
    const notation = page.getByTestId('presentateur-notation-tooltip');
    await expect(notation).toContainText('L’avancement d’un étudiant');
    await expect(notation).not.toContainText('Note /');
    await expect(notation).not.toContainText('undefined');
    await expect(notation).not.toContainText('NaN');
    await expect(page.getByTestId('presentateur-notation-echec')).toHaveCount(0);
    await expect(page.getByTestId('presentateur-participants-nombre')).toHaveText('24');
  });
});
