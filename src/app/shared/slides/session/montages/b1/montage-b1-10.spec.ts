import { INSTANTANE_B1_10 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-10';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-10', INSTANTANE_B1_10, {
  ecrans: 26,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GRAPHE-DROITE',
    'A2-03-COURS',
    'A3-02-COURBE-SOMMET',
    'A3-03-COURS',
    'A4-02-GRAPHE-DEUX-SOMMETS',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-10-A2-02-GRAPHE-DROITE',
      textes: ['toujours le même pas', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_10, 'B1-10-A2-02-GRAPHE-DROITE');

      expect(servi).toContain('toujours le même pas');
      expect(servi).toContain('Données fictives');
    });
  },
});
