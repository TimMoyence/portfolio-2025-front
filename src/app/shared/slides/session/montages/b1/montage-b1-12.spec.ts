import { INSTANTANE_B1_12 } from '../../../../../../testing/fixtures/instantanes/b1/instantane-b1-12';
import {
  decrireLeMontageDeLInstantane,
  texteServiAuPosteEtudiant,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B1-12', INSTANTANE_B1_12, {
  ecrans: 15,
  publicsAuCatalogue: [
    'A1-01-ACCROCHE',
    'A3-01-LECON-EVOLUTIONS',
    'A3-02-LECON-SUITES',
    'A3-03-LECON-AJUSTEMENT',
    'A3-04-LECON-MODELES',
    'A4-02-FICHE-MEMO',
  ],
  textesAuPupitre: [
    {
      ecran: 'B1-12-A1-03-SUJET',
      textes: ['La connexion internet des ménages', '81,7', 'Insee'],
    },
  ],
  specifiques: () => {
    it('TST-01 · joint le sujet à chaque partie de l’épreuve', () => {
      const parties = INSTANTANE_B1_12.sujet.ecrans.filter(({ id }) => id.includes('-A2-'));

      expect(parties.map(({ renvoi }) => renvoi)).toEqual(parties.map(() => 'B1-12-A1-03-SUJET'));
      expect(texteServiAuPosteEtudiant(INSTANTANE_B1_12, 'B1-12-A1-03-SUJET')).toContain(
        'énoncé officiel',
      );
    });
  },
});
