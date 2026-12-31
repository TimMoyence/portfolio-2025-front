import * as fc from 'fast-check';
import { verifierLaPropriete } from '../../../testing/rendu/proprietes';
import { delaiDeMiseEnLigne, faqDuSite, prixEtDelai, prixPlancher } from './prix-et-delai';

const TOURS = 200;

const offre = fc
  .record({
    prixPlancherHt: fc.integer({ min: 0, max: 999_999 }),
    semainesMin: fc.integer({ min: 1, max: 20 }),
    ecart: fc.integer({ min: 0, max: 20 }),
  })
  .map(({ ecart, ...bornes }) => ({ ...bornes, semainesMax: bornes.semainesMin + ecart }));

const montant = (texte: string): number => Number(/\d[\d\s]*/.exec(texte)?.[0].replace(/\s/g, ''));

describe('simulation : un seul prix, partout où il se lit', () => {
  it('OFF-1 · le montant affiché est celui de l’offre, au chiffre près', () => {
    verifierLaPropriete(
      fc.property(offre, (tiree) => {
        expect(montant(prixPlancher('fr', tiree))).toBe(tiree.prixPlancherHt);
      }),
      TOURS,
    );
  });

  it('OFF-1 · le titre de l’accueil et les questions citent le même prix et le même délai', () => {
    verifierLaPropriete(
      fc.property(offre, (tiree) => {
        const [prix, delai] = faqDuSite('fr', tiree).map(({ reponse }) => reponse);
        const titre = prixEtDelai('fr', tiree);

        expect(montant(titre)).toBe(tiree.prixPlancherHt);
        expect(montant(prix)).toBe(tiree.prixPlancherHt);
        for (const texte of [titre, delai]) expect(texte).toContain(delaiDeMiseEnLigne(tiree));
      }),
      TOURS,
    );
  });
});
