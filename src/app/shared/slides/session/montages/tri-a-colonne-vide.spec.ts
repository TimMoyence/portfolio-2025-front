import type { EcranContent, Role } from '../../../../../cours/content/types';
import { noeudsOmbre } from '../../../../../testing/briques/banc-de-brique';
import {
  DELAI_DE_MONTAGE_MS,
  monterEcran,
  type RevelationDuPupitre,
} from '../../../../../testing/briques/briques-montees';
import { EXTRAIT_DU_B3 } from '../../../../../testing/fixtures/cours-retires/cours-retires';
import {
  ecransDuPupitreDe,
  ecransPublicsDe,
} from '../../../../../testing/fixtures/instantane-de-cours';
import { ecranNomme } from '../../../../../testing/page/montage-d-instantane';
import { setupTestBed } from '../../../../../testing/setup-test-bed';
import { SlideActivityComponent } from '../activite/slide-activity.component';

const TRI_A_COLONNE_VIDE = 'B3-01-A1-13-TRI-ANOMALIES';
const PIOCHE_PLEINE = [10, 0, 0, 0, 0];
const CLASSEMENT_CORRIGE = [0, 4, 2, 0, 4];

async function comptesDesColonnes(
  ecran: EcranContent,
  role: Role,
  revelation: RevelationDuPupitre | null = null,
): Promise<readonly number[]> {
  const monte = await monterEcran(ecran, role, revelation);
  const [brique] = monte.montees();
  const comptes = (brique instanceof HTMLElement ? noeudsOmbre(brique, 'compte') : []).map(
    (compte) => Number(compte.textContent),
  );

  expect(monte.erreurs).withContext(`${ecran.id} en ${role}`).toEqual([]);
  monte.detruire();
  return comptes;
}

describe('un tri dont une colonne reste vide', () => {
  beforeEach(() => setupTestBed({ imports: [SlideActivityComponent] }));

  it(
    'monte le tri A1-13 et sa colonne vide « suspect · automatique » au poste, au pupitre et en projection, chaque colonne comptée juste avant et après la révélation',
    async () => {
      const pupitre = ecranNomme(ecransDuPupitreDe(EXTRAIT_DU_B3), TRI_A_COLONNE_VIDE);
      const poste = ecranNomme(ecransPublicsDe(EXTRAIT_DU_B3), TRI_A_COLONNE_VIDE);
      const revelation: RevelationDuPupitre = {
        donneesFormateur: pupitre.corrigeEcran,
        direct: { pilotage: { revele: true }, resultats: null, comptesJalon: null },
      };

      expect(await comptesDesColonnes(poste, 'etudiant')).toEqual(PIOCHE_PLEINE);
      expect(await comptesDesColonnes(pupitre, 'presentateur')).toEqual(PIOCHE_PLEINE);
      expect(await comptesDesColonnes(pupitre, 'presentateur', revelation)).toEqual(
        CLASSEMENT_CORRIGE,
      );
      expect(await comptesDesColonnes(poste, 'presentateur', revelation)).toEqual(
        CLASSEMENT_CORRIGE,
      );
    },
    DELAI_DE_MONTAGE_MS,
  );
});
