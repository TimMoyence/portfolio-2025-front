import {
  buildCadrans,
  buildCurseur,
  buildDuel,
} from '../../../../../testing/factories/formations/pari.factory';
import { NIVEAUX_DU_PROMPT, parisDe } from '../../../../../testing/formations/paris-montes';
import { FORMATIONS_A_PARIER } from '../contenus/titres';
import { intervalleEnClair, issueDuPari, pariARefaire, reponseEnClair } from './issue-d-un-pari';

describe('PAR-2 · un pari est confirmé quand il rejoint la mesure, bornes comprises', () => {
  for (const [valeur, issue] of [
    [30, 'dementi'],
    [35, 'confirme'],
    [40, 'confirme'],
    [45, 'confirme'],
    [50, 'dementi'],
  ] as const) {
    it(`curseur accepté de 35 à 45, posé à ${valeur} → ${issue}`, () => {
      expect(issueDuPari(buildCurseur(), [valeur])).toBe(issue);
    });
  }

  for (const [reponse, issue] of [
    [[1, 2], 'confirme'],
    [[1, 0], 'dementi'],
    [[0, 2], 'dementi'],
    [[0, 0], 'dementi'],
  ] as const) {
    it(`deux cadrans, réponse ${reponse.join(' et ')} → ${issue}`, () => {
      expect(issueDuPari(buildCadrans(), reponse)).toBe(issue);
    });
  }

  it('une option → confirmée si c’est la bonne, démentie sinon', () => {
    expect(issueDuPari(buildDuel(), [2])).toBe('confirme');
    expect(issueDuPari(buildDuel(), [0])).toBe('dementi');
  });

  it('une réponse se relit en clair, option, curseur ou deux cadrans', () => {
    expect(reponseEnClair(buildDuel(), [0])).toBe('La première');
    expect(reponseEnClair(buildCurseur(), [35])).toBe('35\u00a0%');
    expect(reponseEnClair(buildCurseur(), [0])).toBe('0\u00a0%');
    expect(reponseEnClair(buildCadrans(), [1, 2])).toBe(
      'Les bonnes réponses sont aussi nombreuses\u00a0; Le temps de réponse est plus long',
    );
  });

  it('un intervalle d’une seule valeur se dit en un nombre', () => {
    expect(intervalleEnClair({ min: 39, max: 39 }, '%')).toBe('39\u00a0%');
    expect(intervalleEnClair({ min: 35, max: 45 }, '%')).toBe('de 35 à 45\u00a0%');
    expect(intervalleEnClair({ min: 0, max: 13 }, 'tâches')).toBe('de 0 à 13\u00a0tâches');
  });

  it('chaque curseur publié accepte toute la mesure et part d’une extrémité non acceptée', () => {
    const curseurs = NIVEAUX_DU_PROMPT.flatMap(parisDe).flatMap((pari) =>
      pari.forme === 'curseur' ? [pari] : [],
    );

    expect(curseurs.length).toBe(3);
    for (const pari of curseurs) {
      const { accepte, mesure, bornes, depart, pas } = pari.curseur;
      expect(accepte.min).toBeLessThanOrEqual(mesure.min);
      expect(accepte.max).toBeGreaterThanOrEqual(mesure.max);
      expect([bornes.min, bornes.max]).toContain(depart);
      expect(issueDuPari(pari, [depart])).toBe('dementi');
      expect([accepte.min, accepte.max].map((borne) => (borne - bornes.min) % pas)).toEqual([0, 0]);
    }
  });
});

describe('ETA-1 · pariARefaire pose le cas neuf dans la forme du pari', () => {
  it('un duel → la situation et les questions du refaire, le reste du pari', () => {
    const pari = buildDuel({ echange: [{ de: 'lecteur', texte: 'Tu es sûr ?' }] });
    const aRefaire = pariARefaire(pari);

    expect(aRefaire.situation).toBe('Deux autres demandes, une autre question.');
    expect(aRefaire.forme === 'curseur' ? [] : aRefaire.questions).toEqual(pari.refaire.questions);
    expect(aRefaire.echange).toBeUndefined();
    expect(aRefaire.piece).toBeUndefined();
    expect([aRefaire.pratique, aRefaire.lecon, aRefaire.effet]).toEqual([
      pari.pratique,
      pari.lecon,
      pari.effet,
    ]);
  });

  it('un curseur → le curseur du refaire, jugé sur ses propres bornes', () => {
    const aRefaire = pariARefaire(buildCurseur());

    expect(aRefaire.forme === 'curseur' && aRefaire.curseur.accepte).toEqual({
      min: 100,
      max: 100,
    });
    expect(issueDuPari(aRefaire, [100])).toBe('confirme');
    expect(issueDuPari(aRefaire, [40])).toBe('dementi');
  });

  const publies = FORMATIONS_A_PARIER.flatMap(parisDe);

  for (const pari of publies) {
    it(`${pari.pratique} (${pari.forme}) → un cas neuf, sa réponse juste confirmée, son départ démenti`, () => {
      const aRefaire = pariARefaire(pari);

      expect(aRefaire.forme).toBe(pari.forme);
      expect(aRefaire.situation).not.toBe(pari.situation);
      if (aRefaire.forme === 'curseur') {
        const { accepte, mesure, bornes, depart, pas } = aRefaire.curseur;
        expect(accepte.min).toBeLessThanOrEqual(mesure.min);
        expect(accepte.max).toBeGreaterThanOrEqual(mesure.max);
        expect([bornes.min, bornes.max]).toContain(depart);
        expect(issueDuPari(aRefaire, [depart])).toBe('dementi');
        expect(issueDuPari(aRefaire, [accepte.max])).toBe('confirme');
        expect([accepte.min, accepte.max].map((borne) => (borne - bornes.min) % pas)).toEqual([
          0, 0,
        ]);
      } else {
        const questions = pari.forme === 'curseur' ? [] : pari.questions;
        expect(aRefaire.questions.length).toBe(questions.length);
        expect(aRefaire.questions.map(({ intitule }) => intitule)).not.toEqual(
          questions.map(({ intitule }) => intitule),
        );
        expect(
          issueDuPari(
            aRefaire,
            aRefaire.questions.map(({ juste }) => juste),
          ),
        ).toBe('confirme');
      }
    });
  }
});

describe('TXT-1 · deux réponses se lisent en phrases', () => {
  const aDeuxQuestions = NIVEAUX_DU_PROMPT.flatMap(parisDe).flatMap((pari) =>
    pari.forme !== 'curseur' && pari.questions.length === 2 ? [pari] : [],
  );
  const refairesADeuxQuestions = NIVEAUX_DU_PROMPT.flatMap(parisDe)
    .map(pariARefaire)
    .flatMap((pari) => (pari.forme !== 'curseur' && pari.questions.length === 2 ? [pari] : []));

  it('compte les trois paris à deux questions', () => {
    expect(
      aDeuxQuestions.map(({ pratique }) => pratique).sort((a, b) => a.localeCompare(b)),
    ).toEqual(['approches', 'exigences', 'reflechis']);
  });

  it('écrit le pari des exigences en deux phrases séparées par un point-virgule insécable', () => {
    const exigences = aDeuxQuestions.find(({ pratique }) => pratique === 'exigences');

    expect(exigences && reponseEnClair(exigences, [1, 0])).toBe(
      'Les 19 consignes, données ensemble, sont suivies moins bien que données une par une\u00a0; ' +
        'Au changement de version, ce qui recule le plus souvent, ce sont les exigences que personne n’a écrites',
    );
  });

  it('compte autant de refaires à deux questions', () => {
    expect(refairesADeuxQuestions.length).toBe(aDeuxQuestions.length);
  });

  for (const [pari, nature] of [
    ...aDeuxQuestions.map((pari) => [pari, 'pari'] as const),
    ...refairesADeuxQuestions.map((pari) => [pari, 'refaire'] as const),
  ]) {
    it(`finit chaque intitulé du ${nature} ${pari.pratique} par une option en minuscule, sans virgule`, () => {
      const [premiere, seconde] = pari.questions;
      for (const [une, autre] of premiere.options.flatMap((_, rangUne) =>
        seconde.options.map((__, rangAutre) => [rangUne, rangAutre] as const),
      )) {
        const phrase = reponseEnClair(pari, [une, autre]);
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
