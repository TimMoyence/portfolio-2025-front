import { INSTANTANE_B2_08 } from '../../../../../../testing/fixtures/instantanes/b2/instantane-b2-08';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B2-08', INSTANTANE_B2_08, {
  ecrans: 28,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A1-02-DOSSIER',
    'A1-05-RAPPEL-DERIVEE',
    'A2-02-ENFANT-POTAGER',
    'A2-03-ENFANT-ENGRENAGES',
    'A2-04-COURS',
    'A3-02-GRAPHE-COUT-MOYEN',
    'A3-03-COURS',
    'A3-06-GRAPHE-MARCHE',
    'A4-02-GRAPHE-DROITE-K',
    'A4-03-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B2-08-A1-02-DOSSIER',
      textes: ['Le dossier de la voile Brise', 'Données fictives'],
    },
  ],
  specifiques: () => {
    it('TST-01 · sert au poste étudiant le dossier de l’entreprise fictive, déclaré tel', () => {
      const servi = texteServiAuPosteEtudiant(INSTANTANE_B2_08, 'B2-08-A1-02-DOSSIER');

      expect(servi).toContain('Le dossier de la voile Brise');
      expect(servi).toContain('Données fictives');
    });
  },
});
