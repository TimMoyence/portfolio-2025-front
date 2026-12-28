import { INSTANTANES_DES_COURS_SERVIS } from '../../../../testing/fixtures/instantanes-des-cours';
import { type Plage, valeursGraduees } from './axe-gradue';

const PAS_ROND = /^(1|2|2\.5|3|5)e/;

function plagesDe(valeur: unknown): readonly Plage[] {
  if (typeof valeur !== 'object' || valeur === null) {
    return [];
  }
  return Object.entries(valeur).flatMap(([cle, contenu]) =>
    cle === 'xRange' || cle === 'yRange' ? [contenu as Plage] : plagesDe(contenu),
  );
}

function pasDe(plage: Plage): string {
  const [premiere = 0, deuxieme = 0] = valeursGraduees(plage);
  return Number((deuxieme - premiere).toFixed(6)).toExponential();
}

describe('DES-1 · les axes des cours servis', () => {
  for (const [code, instantane] of INSTANTANES_DES_COURS_SERVIS) {
    const plages = plagesDe(instantane.sujet.ecrans);
    if (plages.length > 0) {
      it(`${code} : chaque axe avance d un pas rond`, () => {
        expect(plages.filter((plage) => !PAS_ROND.test(pasDe(plage)))).toEqual([]);
      });
    }
  }
});
