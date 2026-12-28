import { INSTANTANE_B1_06 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-06';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-06', INSTANTANE_B1_06, {
  ecrans: 25,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GRAPHE-JETONS',
    'A2-03-COURS',
    'A3-02-GRAPHE-ABONNES',
    'A3-03-COURS',
    'A4-02-GRAPHE-CUMUL',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-06-A2-02-GRAPHE-JETONS',
      textes: ['Ajouter toujours 15', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_06, 'B1-06-A2-02-GRAPHE-JETONS');

      expect(servi).toContain('Ajouter toujours 15');
      expect(servi).toContain('Données fictives');
    });
  },
});
