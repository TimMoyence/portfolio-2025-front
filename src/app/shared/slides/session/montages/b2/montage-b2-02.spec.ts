import {
  DELAI_DE_MONTAGE_MS,
  monterEcran,
} from '../../../../../../testing/briques/briques-montees';
import { ecransDuPupitreDe } from '../../../../../../testing/fixtures/instantane-de-cours';
import { INSTANTANE_B2_02 } from '../../../../../../testing/fixtures/instantanes/b2/instantane-b2-02';
import {
  decrireLeMontageDeLInstantane,
  ecranNomme,
} from '../../../../../../testing/page/montage-d-instantane';

decrireLeMontageDeLInstantane('B2-02', INSTANTANE_B2_02, {
  ecrans: 35,
  publicsAuCatalogue: [
    'A1-02-ACCROCHE',
    'A1-04-FACTURES',
    'A1-06-COURS-RESUMER',
    'A1-06-ILLUSTRATION-RESUMER',
    'A1-06-COURS-ECART',
    'A1-06-ILLUSTRATION-ECART',
    'A2-01-NUAGE-RIVAGE',
    'A2-03-COURS-NUAGE',
    'A2-03-ILLUSTRATION-NUAGE',
    'A2-03-COURS-CORRELATION',
    'A2-03-ILLUSTRATION-CORRELATION',
    'A3-02-COURS-DROITE',
    'A3-02-ILLUSTRATION-DROITE',
    'A3-02-COURS-PREVOIR',
    'A3-02-ILLUSTRATION-PREVOIR',
    'A4-01-SITUATION-FIBRE',
    'A4-05-FICHE-MEMO',
  ],
  specifiques: () => {
    it(
      'dessine au pupitre le nuage des six années d’Atelier Rivage',
      async () => {
        const monte = await monterEcran(
          ecranNomme(ecransDuPupitreDe(INSTANTANE_B2_02), 'B2-02-A2-01-NUAGE-RIVAGE'),
          'presentateur',
        );

        expect(monte.erreurs).toEqual([]);
        expect(monte.element.querySelectorAll('[data-testid="slide-scatter-point"]').length).toBe(
          6,
        );
        monte.detruire();
      },
      DELAI_DE_MONTAGE_MS,
    );

    it(
      'dessine au pupitre la droite d’ajustement, ses trois points et leur point moyen',
      async () => {
        const monte = await monterEcran(
          ecranNomme(ecransDuPupitreDe(INSTANTANE_B2_02), 'B2-02-A3-02-ILLUSTRATION-DROITE'),
          'presentateur',
        );

        expect(monte.erreurs).toEqual([]);
        expect(monte.element.querySelector('app-slide-illustration')).toBeNull();
        expect(monte.element.querySelectorAll('[data-testid="slide-scatter-point"]').length).toBe(
          3,
        );
        expect(monte.element.querySelector('[data-testid="slide-scatter-moyen"]')).not.toBeNull();
        expect(monte.element.textContent).toContain('y = 2,5x + 1');
        monte.detruire();
      },
      DELAI_DE_MONTAGE_MS,
    );

    it(
      'pose au pupitre la trace écrite du cours sur la droite d’ajustement',
      async () => {
        const monte = await monterEcran(
          ecranNomme(ecransDuPupitreDe(INSTANTANE_B2_02), 'B2-02-A3-02-COURS-DROITE'),
          'presentateur',
        );

        expect(monte.erreurs).toEqual([]);
        expect(monte.element.textContent?.trim().length).toBeGreaterThan(0);
        monte.detruire();
      },
      DELAI_DE_MONTAGE_MS,
    );
  },
});
