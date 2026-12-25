import { sectionsRendues } from '../../../../testing/dom/catalogue/catalogue-des-formations';
import { formationServie } from '../../../../testing/formations/formation-servie';
import { montagePage } from '../../../../testing/page/montage-page';
import { texteDe } from '../../../../testing/texte/textes-dom';
import { FormationsListComponent } from '../catalogue/formations-list.component';

const TITRE = 'L’IA qui contredit l’IA';
const NIVEAUX = [
  ['Développeurs', '/formations/ia-contredit-ia-developpeurs'],
  ['Décideurs', '/formations/ia-contredit-ia-decideurs'],
] as const;

describe('ICF-1 · la formation existe pour deux publics', () => {
  describe('au catalogue', () => {
    const page = montagePage(FormationsListComponent);
    const racine = (): HTMLElement => page().nativeElement as HTMLElement;

    for (const [publicVise, lien] of NIVEAUX) {
      it(`${publicVise} → une carte à hypothèses vers ${lien}`, () => {
        const section = sectionsRendues(racine()).find(({ titre }) => titre === publicVise);
        const carte = racine().querySelector(`a[href="${lien}"]`)?.closest('.formation');

        expect(section?.liens).toContain(lien);
        expect(texteDe(carte?.querySelector('h3'))).toContain(TITRE);
        expect(texteDe(carte)).toContain('Hypothèses + atelier corrigé');
      });
    }
  });

  for (const [publicVise, lien] of NIVEAUX) {
    it(`${lien} pose ses hypothèses, sans lien vers l’autre niveau (${publicVise})`, async () => {
      const formation = await formationServie(lien.replace('/formations/', ''));
      const autre = NIVEAUX.find(([, autreLien]) => autreLien !== lien)?.[1] ?? '';

      expect(texteDe(formation.querySelector('h1'))).toContain(TITRE);
      expect(formation.querySelectorAll('app-hypothese').length).toBeGreaterThanOrEqual(4);
      expect(formation.querySelector(`a[href="${autre}"]`)).toBeNull();
    });
  }
});
