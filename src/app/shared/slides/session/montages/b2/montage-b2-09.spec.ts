import { INSTANTANE_B2_09 } from '../../../../../../testing/fixtures/instantanes/b2/instantane-b2-09';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B2-09', INSTANTANE_B2_09, {
  ecrans: 28,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A1-02-DOSSIER',
    'A1-05-RAPPEL-LYCEE',
    'A2-02-ENFANT-RUISSEAUX',
    'A2-03-ARBRE-PAIEMENTS',
    'A2-04-COURS',
    'A3-02-ARBRE-RETOURS',
    'A3-03-COURS',
    'A4-02-ENFANT-PIECE',
    'A4-03-ARBRE-LETTRE',
    'A4-04-COURS',
    'A5-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B2-09-A2-03-ARBRE-PAIEMENTS',
      textes: ['Le paiement sur la boutique', '0,4225', 'Lecture professionnelle'],
    },
  ],
  specifiques: () => {
    it('ARB-01 · sert au poste étudiant l’arbre des paiements avec le produit de chaque chemin', () => {
      const arbre = texteServiAuPosteEtudiant(INSTANTANE_B2_09, 'B2-09-A2-03-ARBRE-PAIEMENTS');

      expect(arbre).toContain('"renderer":"arbre"');
      expect(arbre).toContain('"produit":0.28');
      expect(arbre).toContain('"produit":0.2275');
    });
  },
});
