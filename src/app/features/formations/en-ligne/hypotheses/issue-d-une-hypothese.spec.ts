import {
  buildCadrans,
  buildCurseur,
  buildDuel,
} from '../../../../../testing/factories/formations/hypothese.factory';
import {
  NIVEAUX_DU_PROMPT,
  hypothesesDe,
} from '../../../../../testing/formations/hypotheses-montees';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';
import type { Hypothese } from './hypothese.model';
import {
  choixEnClair,
  intervalleEnClair,
  issueDeLHypothese,
  hypotheseARefaire,
  reponseEnClair,
} from './issue-d-une-hypothese';

describe('PAR-2 · une hypothèse est confirmée quand elle rejoint la mesure, bornes comprises', () => {
  for (const [valeur, issue] of [
    [30, 'dementi'],
    [35, 'confirme'],
    [40, 'confirme'],
    [45, 'confirme'],
    [50, 'dementi'],
  ] as const) {
    it(`curseur J’accepte de 35 à 45, posé à ${valeur} → ${issue}`, () => {
      expect(issueDeLHypothese(buildCurseur(), [valeur])).toBe(issue);
    });
  }

  for (const [reponse, issue] of [
    [[1, 2], 'confirme'],
    [[1, 0], 'dementi'],
    [[0, 2], 'dementi'],
    [[0, 0], 'dementi'],
  ] as const) {
    it(`deux cadrans, réponse ${reponse.join(' et ')} → ${issue}`, () => {
      expect(issueDeLHypothese(buildCadrans(), reponse)).toBe(issue);
    });
  }

  it('une option → confirmée si c’est la bonne, démentie sinon', () => {
    expect(issueDeLHypothese(buildDuel(), [2])).toBe('confirme');
    expect(issueDeLHypothese(buildDuel(), [0])).toBe('dementi');
  });

  it('une réponse se relit en clair, option, curseur ou deux cadrans', () => {
    expect(reponseEnClair(buildDuel(), [0])).toBe('La première');
    expect(reponseEnClair(buildCurseur(), [35])).toBe('35\u00a0%');
    expect(reponseEnClair(buildCurseur(), [0])).toBe('0\u00a0%');
    expect(reponseEnClair(buildCadrans(), [1, 2])).toBe(
      'Les bonnes réponses sont aussi nombreuses\u00a0; Le temps de réponse est plus long',
    );
  });

  it('le choix seul, sans l’intitulé que la mesure redit', () => {
    expect(choixEnClair(buildDuel(), [0])).toBe('La première');
    expect(choixEnClair(buildCurseur(), [35])).toBe('35\u00a0%');
    expect(choixEnClair(buildCadrans(), [1, 2])).toBe('aussi nombreuses\u00a0; plus long');
  });

  it('un intervalle d’une seule valeur se dit en un nombre', () => {
    expect(intervalleEnClair({ min: 39, max: 39 }, '%')).toBe('39\u00a0%');
    expect(intervalleEnClair({ min: 35, max: 45 }, '%')).toBe('de 35 à 45\u00a0%');
    expect(intervalleEnClair({ min: 0, max: 13 }, 'tâches')).toBe('de 0 à 13\u00a0tâches');
  });

  it('chaque curseur publié accepte toute la mesure et part d’une extrémité non acceptée', () => {
    const curseurs = NIVEAUX_DU_PROMPT.flatMap(hypothesesDe).flatMap((hypothese) =>
      hypothese.forme === 'curseur' ? [hypothese] : [],
    );

    expect(curseurs.length).toBe(3);
    for (const hypothese of curseurs) {
      const { accepte, mesure, bornes, depart, pas } = hypothese.curseur;
      expect(accepte.min).toBeLessThanOrEqual(mesure.min);
      expect(accepte.max).toBeGreaterThanOrEqual(mesure.max);
      expect([bornes.min, bornes.max]).toContain(depart);
      expect(issueDeLHypothese(hypothese, [depart])).toBe('dementi');
      expect([accepte.min, accepte.max].map((borne) => (borne - bornes.min) % pas)).toEqual([0, 0]);
    }
  });
});

describe('ETA-1 · hypotheseARefaire pose le cas neuf dans la forme de l’hypothèse', () => {
  it('un duel → la situation et les questions du refaire, le reste de l’hypothèse', () => {
    const hypothese = buildDuel({ echange: [{ de: 'lecteur', texte: 'Tu es sûr ?' }] });
    const aRefaire = hypotheseARefaire(hypothese);

    expect(aRefaire.situation).toBe('Deux autres demandes, une autre question.');
    expect(aRefaire.forme === 'curseur' ? [] : aRefaire.questions).toEqual(
      hypothese.refaire.questions,
    );
    expect(aRefaire.echange).toBeUndefined();
    expect(aRefaire.piece).toBeUndefined();
    expect([aRefaire.pratique, aRefaire.lecon, aRefaire.effet]).toEqual([
      hypothese.pratique,
      hypothese.lecon,
      hypothese.effet,
    ]);
  });

  it('un curseur → le curseur du refaire, jugé sur ses propres bornes', () => {
    const aRefaire = hypotheseARefaire(buildCurseur());

    expect(aRefaire.forme === 'curseur' && aRefaire.curseur.accepte).toEqual({
      min: 100,
      max: 100,
    });
    expect(issueDeLHypothese(aRefaire, [100])).toBe('confirme');
    expect(issueDeLHypothese(aRefaire, [40])).toBe('dementi');
  });

  const publies = FORMATIONS_A_HYPOTHESES.flatMap(hypothesesDe);

  for (const hypothese of publies) {
    it(`${hypothese.pratique} (${hypothese.forme}) → un cas neuf, sa réponse juste confirmée, son départ refusé`, () => {
      const aRefaire = hypotheseARefaire(hypothese);

      expect(aRefaire.forme).toBe(hypothese.forme);
      expect(aRefaire.situation).not.toBe(hypothese.situation);
      if (aRefaire.forme === 'curseur') {
        const { accepte, mesure, bornes, depart, pas } = aRefaire.curseur;
        expect(accepte.min).toBeLessThanOrEqual(mesure.min);
        expect(accepte.max).toBeGreaterThanOrEqual(mesure.max);
        expect([bornes.min, bornes.max]).toContain(depart);
        expect(issueDeLHypothese(aRefaire, [depart])).toBe('dementi');
        expect(issueDeLHypothese(aRefaire, [accepte.max])).toBe('confirme');
        expect([accepte.min, accepte.max].map((borne) => (borne - bornes.min) % pas)).toEqual([
          0, 0,
        ]);
      } else {
        const questions = hypothese.forme === 'curseur' ? [] : hypothese.questions;
        expect(aRefaire.questions.length).toBe(questions.length);
        expect(aRefaire.questions.map(({ intitule }) => intitule)).not.toEqual(
          questions.map(({ intitule }) => intitule),
        );
        expect(
          issueDeLHypothese(
            aRefaire,
            aRefaire.questions.map(({ juste }) => juste),
          ),
        ).toBe('confirme');
      }
    });
  }
});

describe('TXT-1 · deux réponses se lisent en phrases', () => {
  const hypotheses = NIVEAUX_DU_PROMPT.flatMap(hypothesesDe);
  const deuxQuestionsParmi = (toutes: readonly Hypothese[]) =>
    toutes.flatMap((hypothese) =>
      hypothese.forme !== 'curseur' && hypothese.questions.length === 2 ? [hypothese] : [],
    );
  const aDeuxQuestions = deuxQuestionsParmi(hypotheses);
  const refairesADeuxQuestions = deuxQuestionsParmi(hypotheses.map(hypotheseARefaire));

  it('compte les trois hypothèses à deux questions', () => {
    expect(
      aDeuxQuestions.map(({ pratique }) => pratique).sort((a, b) => a.localeCompare(b)),
    ).toEqual(['approches', 'exigences', 'reflechis']);
  });

  it('écrit l’hypothèse des exigences en deux phrases séparées par un point-virgule insécable', () => {
    const exigences = aDeuxQuestions.find(({ pratique }) => pratique === 'exigences');

    expect(exigences && reponseEnClair(exigences, [1, 0])).toBe(
      'Les 19 consignes, données ensemble, sont suivies moins bien que données une par une\u00a0; ' +
        'Au changement de version, ce qui recule le plus souvent, ce sont les exigences que personne n’a écrites',
    );
  });

  it('compte autant de refaires à deux questions', () => {
    expect(refairesADeuxQuestions.length).toBe(aDeuxQuestions.length);
  });

  for (const [hypothese, nature] of [
    ...aDeuxQuestions.map((hypothese) => [hypothese, 'hypothese'] as const),
    ...refairesADeuxQuestions.map((hypothese) => [hypothese, 'refaire'] as const),
  ]) {
    it(`finit chaque intitulé du ${nature} ${hypothese.pratique} par une option en minuscule, sans virgule`, () => {
      const [premiere, seconde] = hypothese.questions;
      for (const [une, autre] of premiere.options.flatMap((_, rangUne) =>
        seconde.options.map((__, rangAutre) => [rangUne, rangAutre] as const),
      )) {
        const phrase = reponseEnClair(hypothese, [une, autre]);
        const premierNom = premiere.options[une].nom;
        const secondNom = seconde.options[autre].nom;

        expect(phrase).toBe(
          `${premiere.intitule} ${premierNom}\u00a0; ${seconde.intitule} ${secondNom}`,
        );
        expect([premierNom[0], secondNom[0]]).toEqual([
          premierNom[0].toLocaleLowerCase('fr'),
          secondNom[0].toLocaleLowerCase('fr'),
        ]);
        expect(phrase).not.toContain('\u0020;');
      }
    });
  }
});
