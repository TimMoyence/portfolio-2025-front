import { INSTANTANE_B1_07 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-07';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-07', INSTANTANE_B1_07, {
  ecrans: 24,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GRAPHE-SEUIL',
    'A2-03-COURS',
    'A3-02-GRAPHE-CUMUL',
    'A3-03-COURS',
    'A4-02-GRAPHE-PASSAGES',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-07-A2-02-GRAPHE-SEUIL',
      textes: ['Le premier point au-dessus de la ligne', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_07, 'B1-07-A2-02-GRAPHE-SEUIL');

      expect(servi).toContain('Le premier point au-dessus de la ligne');
      expect(servi).toContain('Données fictives');
    });
  },
});
