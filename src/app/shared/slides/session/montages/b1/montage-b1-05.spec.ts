import { INSTANTANE_B1_05 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-05';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-05', INSTANTANE_B1_05, {
  ecrans: 26,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A2-02-GROUPES',
    'A2-03-COURS',
    'A3-02-ENFANT-PORTILLON',
    'A3-03-KARTING',
    'A3-04-COURS',
    'A4-02-VITRINE',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-05-A4-05-FICHIER-CLIENTS',
      textes: ['Le fichier des clients de la boutique en ligne', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant des données fictives déclarées telles', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B1_05, 'B1-05-A4-05-FICHIER-CLIENTS');

      expect(servi).toContain('Le fichier des clients de la boutique en ligne');
      expect(servi).toContain('Données fictives');
    });
  },
});
