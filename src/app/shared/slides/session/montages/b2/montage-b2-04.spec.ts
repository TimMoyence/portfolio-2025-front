import { INSTANTANE_B2_04 } from '../../../../../../testing/fixtures/instantanes/b2/instantane-b2-04';
import {
  decrireLeMontageDeLInstantane,
  fautesDuRappel,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B2-04', INSTANTANE_B2_04, {
  ecrans: 36,
  publicsAuCatalogue: [
    'A1-02-ACCROCHE',
    'A1-04-ACQUIS',
    'A1-05-HISTORIQUE',
    'A1-07-ILLUSTRATION-LOYER',
    'A1-07-COURS-ARITHMETIQUE',
    'A1-08-ILLUSTRATION-POINTS-ALIGNES',
    'A1-08-COURS-RAISON-TABLEUR',
    'A2-02-ILLUSTRATION-LIVRET',
    'A2-02-COURS-GEOMETRIQUE',
    'A3-01-GRAPHIQUE',
    'A3-03-ILLUSTRATION-TIRELIRE',
    'A3-03-COURS-SEUIL',
    'A3-04-ILLUSTRATION-BAIL',
    'A3-04-COURS-SOMME',
    'A4-01-SITUATION-BOUTIQUE',
    'A4-05-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B2-04-A1-04-ACQUIS',
      textes: ['Information chiffrée', 'Séries statistiques', 'Logique'],
    },
    { ecran: 'B2-04-A1-05-HISTORIQUE', textes: ['826', 'Données fictives'] },
    { ecran: 'B2-04-A1-07-COURS-ARITHMETIQUE', textes: ['uₙ'] },
    { ecran: 'B2-04-A2-02-COURS-GEOMETRIQUE', textes: ['qⁿ'] },
    { ecran: 'B2-04-A3-01-GRAPHIQUE', textes: ['Hypothèse A', 'Hypothèse B'] },
  ],
  saisiesDuPosteEtudiant: [
    {
      ecran: 'B2-04-A3-06-TABLEAU-ALGORITHME',
      textes: [],
      selecteur: '[data-testid="cellule"][data-role="saisie"]',
    },
  ],
  specifiques: () => {
    it('rappelle sans code l’information chiffrée, les séries statistiques et la logique', () => {
      expect(
        fautesDuRappel(INSTANTANE_B2_04, 'B2-04-A1-04-ACQUIS', [
          'Information chiffrée',
          'Séries statistiques',
          'Logique',
        ]),
      ).toEqual([]);
    });
  },
});
