import { INSTANTANE_B1_09 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-09';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-09', INSTANTANE_B1_09, {
  ecrans: 25,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GRAPHE-PAIEMENTS',
    'A2-03-COURS',
    'A3-02-GRAPHE-PARTS',
    'A3-03-COURS',
    'A4-02-GRAPHE-DUREES',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-09-A2-02-GRAPHE-PAIEMENTS',
      textes: ['Ce que la banque prête contre quatre paiements', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_09, 'B1-09-A2-02-GRAPHE-PAIEMENTS');

      expect(servi).toContain('Ce que la banque prête contre quatre paiements');
      expect(servi).toContain('Données fictives');
    });
  },
});
