import { TestBed } from '@angular/core/testing';
import {
  buildCadrans,
  buildCurseur,
  buildDuel,
} from '../../../../../../testing/factories/formations/hypothese.factory';
import {
  hypothesesDe,
  hypothesesMontees,
} from '../../../../../../testing/formations/hypotheses-montees';
import { texteDe } from '../../../../../../testing/texte/textes-dom';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';

const SANS_CHOIX = 'Choisissez une réponse avant de valider.';
const CADRANS_INCOMPLETS = 'Répondez aux deux questions avant de valider.';

const contenuDuStockage = (): string =>
  JSON.stringify([{ ...localStorage }, { ...sessionStorage }]);

describe('PAR-1 · une hypothèse cache son résultat, puis se verrouille', () => {
  const monter = () => hypothesesMontees([buildDuel(), buildCurseur(), buildCadrans()]);
  const validerLaPremiere = () => {
    const hypotheses = monter();
    hypotheses.repondre(1, [0]);
    hypotheses.valider(1);
    return hypotheses;
  };

  it('avant l’hypothèse → ni effet, ni issue, ni chiffre d’étude, ni lien arXiv', () => {
    const hypotheses = monter();

    for (const numero of [1, 2, 3]) {
      const carte = hypotheses.carte(numero);
      expect(carte.querySelector('.hypothese__resultat')).toBeNull();
      expect(carte.innerHTML).not.toContain('arxiv.org');
      expect(texteDe(carte)).not.toMatch(
        /Hypothèse (confirmée|démentie)|Ça (aide|nuit|dépend|ne change)/,
      );
      expect(texteDe(carte)).not.toContain(buildDuel().preuves[0].mesure);
      expect(texteDe(carte)).not.toContain('39');
    }
  });

  it('« La première » puis « Je valide » → verrouillé, résultat sur place, les autres intacts', () => {
    const hypotheses = validerLaPremiere();
    const carte = hypotheses.carte(1);

    expect(hypotheses.resultat(1)).toContain('Votre hypothèse\u00a0: La première');
    expect(hypotheses.resultat(1)).toContain('Hypothèse démentie');
    expect(hypotheses.resultat(1)).toContain('Ça ne change rien');
    expect(hypotheses.resultat(1)).toContain(buildDuel().preuves[0].mesure);
    expect(carte.querySelector('a')?.getAttribute('href')).toBe('https://arxiv.org/abs/2512.05858');
    expect([...carte.querySelectorAll('input')].every((champ) => champ.matches(':disabled'))).toBe(
      true,
    );
    expect([...carte.querySelectorAll('button')].map(texteDe)).not.toContain('Je valide');
    expect(hypotheses.carte(2).querySelector('.hypothese__resultat')).toBeNull();
    expect(hypotheses.carte(3).querySelector('.hypothese__resultat')).toBeNull();
  });

  it('une hypothèse démentie dit ce qui a été mesuré', () => {
    const hypotheses = validerLaPremiere();

    expect(hypotheses.resultat(1)).toContain('La mesure\u00a0: Aucune différence');
  });

  it('le focus va au titre du résultat', async () => {
    validerLaPremiere();
    await Promise.resolve();

    expect(texteDe(document.activeElement)).toBe('Hypothèse démentie');
  });

  it('curseur posé à 35 → « Votre hypothèse : 35 % », mesure et tolérance distinctes', () => {
    const hypotheses = monter();
    hypotheses.repondre(2, [35]);
    hypotheses.valider(2);

    expect(hypotheses.resultat(2)).toContain('Hypothèse confirmée');
    expect(hypotheses.resultat(2)).toContain('Votre hypothèse\u00a0: 35\u00a0%');
    expect(hypotheses.resultat(2)).toContain('La mesure\u00a0: 39\u00a0%');
    expect(hypotheses.resultat(2)).toContain('J’accepte de 35 à 45\u00a0%');
  });

  it('curseur déplacé puis ramené à 0 → « Votre hypothèse : 0 % »', () => {
    const hypotheses = monter();
    hypotheses.repondre(2, [20]);
    hypotheses.repondre(2, [0]);

    expect(texteDe(hypotheses.carte(2).querySelector('output'))).toBe('0\u00a0%');

    hypotheses.valider(2);

    expect(hypotheses.resultat(2)).toContain('Votre hypothèse\u00a0: 0\u00a0%');
    expect(hypotheses.resultat(2)).toContain('Hypothèse démentie');
  });

  it('sans choix → refus ; une réponse choisie ensuite l’efface et ouvre le résultat', () => {
    const hypotheses = monter();
    hypotheses.valider(1);

    expect(hypotheses.refus(1)).toBe(SANS_CHOIX);

    hypotheses.repondre(1, [2]);
    hypotheses.valider(1);

    expect(hypotheses.refus(1)).toBe('');
    expect(hypotheses.resultat(1)).toContain('Hypothèse confirmée');
  });

  it('deux cadrans, un seul ou aucun rempli → refus qui le dit', () => {
    const hypotheses = monter();
    hypotheses.valider(3);

    expect(hypotheses.refus(3)).toBe(CADRANS_INCOMPLETS);

    hypotheses.repondre(3, [1]);
    hypotheses.valider(3);

    expect(hypotheses.refus(3)).toBe(CADRANS_INCOMPLETS);
    expect(hypotheses.carte(3).querySelector('.hypothese__resultat')).toBeNull();
  });

  it('option cochée avant que la page réponde → elle compte', () => {
    const hypotheses = monter();
    const option = hypotheses.carte(1).querySelectorAll<HTMLInputElement>('input[type="radio"]')[1];
    option.checked = true;
    hypotheses.valider(1);

    expect(hypotheses.resultat(1)).toContain('Votre hypothèse\u00a0: La seconde');
  });

  it('page neuve → rien de coché, et le navigateur n’a pas à restaurer les champs', () => {
    const premiere = monter();
    premiere.repondre(1, [0]);
    premiere.valider(1);
    premiere.racine.remove();
    TestBed.resetTestingModule();

    const formulaires = [...monter().racine.querySelectorAll('form')];

    expect(formulaires.length).toBe(3);
    expect(formulaires.map((formulaire) => formulaire.getAttribute('autocomplete'))).toEqual([
      'off',
      'off',
      'off',
    ]);
    expect(formulaires.flatMap((f) => [...f.querySelectorAll('input:checked')])).toEqual([]);
  });

  for (const [cas, hypothese, cochee, refus] of [
    ['une question sans réponse', buildDuel(), null, 'Choisissez une réponse avant de valider.'],
    [
      'deux questions, une seule répondue',
      buildCadrans(),
      1,
      'Répondez aux deux questions avant de valider.',
    ],
  ] as const) {
    it(`cas refait, ${cas} → le refus de l’hypothèse, aucun verdict`, () => {
      const montes = hypothesesMontees([hypothese]);
      montes.poser(1, 'juste');
      const refaire = montes.refaire(1);
      if (cochee !== null) {
        refaire?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[cochee].click();
      }
      montes.validerLeRefaire(1);

      expect(texteDe(refaire?.querySelector('[role="alert"]'))).toBe(refus);
      expect(refaire?.querySelector('.refaire__verdict')).toBeNull();
    });
  }

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → toutes les hypothèses posées, rien n’est envoyé ni gardé`, () => {
      const requetes = [spyOn(window, 'fetch'), spyOn(XMLHttpRequest.prototype, 'open')];
      const avant = contenuDuStockage();
      const attendus = hypothesesDe(slug);
      const hypotheses = hypothesesMontees(attendus);
      attendus.forEach((_, rang) => hypotheses.poser(rang + 1, 'faux'));

      expect(attendus.length).toBeGreaterThan(4);
      expect(hypotheses.racine.querySelectorAll('.hypothese__resultat').length).toBe(
        attendus.length,
      );
      for (const requete of requetes) expect(requete).not.toHaveBeenCalled();
      expect(contenuDuStockage()).toBe(avant);
    });

    it(`${slug} → le résultat d’une hypothèse ne nomme aucune autre hypothèse`, () => {
      const attendus = hypothesesDe(slug);

      expect(attendus.length).toBeGreaterThan(4);
      for (const { nom, lecon } of attendus) {
        for (const autre of attendus.filter((candidat) => candidat.nom !== nom)) {
          expect(lecon.toLowerCase()).not.toContain(autre.nom.toLowerCase());
        }
      }
    });
  }
});
