import { estLuParLeFormateur, estUnRefus } from './etat-libre';

const LUS = ['enregistre', 'attente_reseau', 'attente_limite', 'ecran_non_servi'] as const;
const REFUS = ['seance_non_demarree', 'seance_terminee', 'phase_fermee', 'echec'] as const;

describe('état d un envoi libre', () => {
  for (const etat of LUS) {
    it(`${etat} : le formateur lit le texte, ce n est pas un refus`, () => {
      expect(estLuParLeFormateur(etat)).toBeTrue();
      expect(estUnRefus(etat)).toBeFalse();
    });
  }

  for (const etat of REFUS) {
    it(`${etat} : un refus, le formateur ne lit pas ce texte`, () => {
      expect(estUnRefus(etat)).toBeTrue();
      expect(estLuParLeFormateur(etat)).toBeFalse();
    });
  }

  for (const etat of ['envoi', 'vide']) {
    it(`${etat} : ni lu ni refusé`, () => {
      expect(estLuParLeFormateur(etat)).toBeFalse();
      expect(estUnRefus(etat)).toBeFalse();
    });
  }

  it('une réponse sans envoi n est pas un refus', () => {
    expect(estUnRefus(undefined)).toBeFalse();
  });
});
