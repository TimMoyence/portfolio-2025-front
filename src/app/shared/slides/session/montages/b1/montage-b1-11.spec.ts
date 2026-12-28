import { INSTANTANE_B1_11 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-11';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-11', INSTANTANE_B1_11, {
  ecrans: 24,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-COURBE-PENTE',
    'A2-03-COURS',
    'A3-02-GRAPHE-EXPONENTIELLE',
    'A3-03-COURS',
    'A4-02-GRAPHE-LOGARITHME',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-11-A3-02-GRAPHE-EXPONENTIELLE',
      textes: ['De plus en plus vite', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_11, 'B1-11-A3-02-GRAPHE-EXPONENTIELLE');

      expect(servi).toContain('De plus en plus vite');
      expect(servi).toContain('Données fictives');
    });
  },
});
