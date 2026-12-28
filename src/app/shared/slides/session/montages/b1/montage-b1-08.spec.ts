import { INSTANTANE_B1_08 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-08';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-08', INSTANTANE_B1_08, {
  ecrans: 25,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GRAPHE-INTERETS',
    'A2-03-COURS',
    'A3-02-GRAPHE-ACTUELLE',
    'A3-03-COURS',
    'A4-02-GRAPHE-VERSEMENTS',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-08-A2-02-GRAPHE-INTERETS',
      textes: ['Laisser ses intérêts rapporter, ou non', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_08, 'B1-08-A2-02-GRAPHE-INTERETS');

      expect(servi).toContain('Laisser ses intérêts rapporter, ou non');
      expect(servi).toContain('Données fictives');
    });
  },
});
