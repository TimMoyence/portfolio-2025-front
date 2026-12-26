import {
  hypothesesDe,
  hypothesesMontees,
} from '../../../../../../testing/formations/hypotheses-montees';
import { texteDe } from '../../../../../../testing/texte/textes-dom';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';
import { hypotheseARefaire } from '../issue-d-une-hypothese';

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ');

const formeRendue = (zone: HTMLElement | null): string => {
  const questions = zone?.querySelectorAll('fieldset').length ?? 0;
  return zone?.querySelector('input[type="range"]') ? 'curseur' : `${questions} question(s)`;
};

describe('ETA-1 · chaque hypothèse se refait sur un cas neuf', () => {
  for (const slug of FORMATIONS_A_HYPOTHESES) {
    const hypotheses = hypothesesDe(slug);

    hypotheses.forEach((hypothese, rang) => {
      const numero = rang + 1;
      const issue = rang % 2 === 0 ? 'juste' : 'faux';

      it(`${slug}, ${hypothese.pratique} → un cas neuf sous la leçon, répondu une fois (${issue})`, () => {
        const montes = hypothesesMontees(hypotheses);
        const aRefaire = hypotheseARefaire(hypothese);

        expect(montes.refaire(numero)).toBeNull();

        montes.poser(numero, 'juste');
        const refaire = montes.refaire(numero);

        expect(texteDe(refaire)).toContain(enLigne(aRefaire.situation));
        expect(aRefaire.situation).not.toBe(hypothese.situation);
        expect(formeRendue(refaire)).toBe(formeRendue(montes.carte(numero)));
        expect(texteDe(refaire?.querySelector('.refaire__verdict'))).toBe('');

        montes.refaireEn(numero, issue);

        expect(texteDe(refaire?.querySelector('.refaire__verdict'))).toBe(
          issue === 'juste' ? 'Bien vu' : 'Pas encore',
        );
        expect(texteDe(refaire?.querySelector('.refaire__lecon'))).toBe(enLigne(hypothese.lecon));
        const champs = [...(refaire?.querySelectorAll('fieldset, input[type="range"]') ?? [])];
        expect(champs.length).toBeGreaterThan(0);
        expect(champs.every((champ) => champ.matches(':disabled'))).toBeTrue();
        expect(
          [...(refaire?.querySelectorAll('button') ?? [])].map((bouton) => texteDe(bouton)),
        ).not.toContain('Je valide');
        expect(montes.bilan()).toMatch(new RegExp(`^1 hypothèse posée sur ${hypotheses.length},`));
      });
    });

    it(`${slug}, tous les refaires ouverts → des noms refaire-<pratique>-<rang>, aucun id en double`, () => {
      const montes = hypothesesMontees(hypotheses);
      hypotheses.forEach((_, rang) => montes.poser(rang + 1, 'juste'));

      const refaires = [...montes.racine.querySelectorAll('.refaire')];
      const noms = refaires.flatMap((refaire) =>
        [...refaire.querySelectorAll('input')].map((champ) => champ.name),
      );
      const ids = [...montes.racine.querySelectorAll('[id]')].map(({ id }) => id);

      expect(refaires.length).toBe(hypotheses.length);
      expect(noms.length).toBeGreaterThan(hypotheses.length);
      expect(noms.filter((nom) => !/^refaire-[a-z-]+-\d$/.test(nom))).toEqual([]);
      expect(ids.filter((id, rang) => ids.indexOf(id) !== rang)).toEqual([]);
      expect(montes.racine.querySelectorAll('.hypothese .refaire').length).toBe(0);
    });
  }
});
