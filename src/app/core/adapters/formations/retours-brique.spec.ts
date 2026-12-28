import type { RetourBrique } from '../../ports/formations.port';
import {
  buildProgressionDesEnigmes,
  buildSortiesMachine,
  buildSortiesMachineATrenteAns,
} from '../../../../testing/factories/formations/cours.factory';
import {
  buildEtatDesEnigmes,
  buildEtatParticipant,
  buildVerdictTentative,
} from '../../../../testing/factories/formations/formations.factory';
import {
  buildReponseRelue,
  SANS_RETOUR,
} from '../../../../testing/factories/formations/reponse-relue.factory';
import {
  ajouterRetours,
  avecLesLeconsServies,
  questionsAuVerdictRetenu,
  remplacerRetour,
  retirerLesRefus,
  retourDeProduction,
  retourDeRefus,
  retourDeReponse,
  retourDeTentative,
  retourDuSecondEssai,
  retourServi,
  retoursDeLEtat,
  verdictsServis,
} from './retours-brique';

const QUESTION = 'b2-01-a4-feuille-canaux';
const PRODUCTION = 'b2-01-a4-tableau-canaux';
const PARCOURS = 'b2-01-a6-coffre';
const ECRAN = 'B2-01-A4-02-FEUILLE-CANAUX';

const DETAIL = { cle: 'E3', juste: false, libelleConfusion: 'Base de départ oubliée' };
const FEUILLE_ENVOYEE = { type: 'feuille', cellules: { E3: '=E2*1,05' } } as const;
const NE_SAIT_PAS = { type: 'feuille', neSaitPas: true } as const;
const VERDICT_DU_NE_SAIT_PAS = {
  correcte: false,
  score: 0,
  details: [
    { cle: 'E3', juste: false, libelleConfusion: null },
    { cle: 'E4', juste: false, libelleConfusion: null },
  ],
  libelleConfusion: null,
};

function reponseServie(overrides: Parameters<typeof buildReponseRelue>[0] = {}) {
  return buildReponseRelue({ questionId: QUESTION, ...overrides });
}

describe('traduction des verdicts du serveur en retours de brique', () => {
  it('traduit un verdict de réponse sans inventer de détail', () => {
    expect(
      retourDeReponse(QUESTION, { reussite: false, libelleConfusion: 'Taux annuel divisé par 12' }),
    ).toEqual({
      kind: 'verdict-reponse',
      questionId: QUESTION,
      correcte: false,
      libelleConfusion: 'Taux annuel divisé par 12',
    });
  });

  it('QA-12 · ne fait aucun retour d’une réponse dont le serveur retient encore le verdict', () => {
    expect(retourDeReponse(QUESTION, { reussite: null, libelleConfusion: null })).toBeNull();
  });

  it('traduit un verdict de production avec son score et ses détails', () => {
    expect(
      retourDeProduction(
        PRODUCTION,
        {
          correcte: false,
          score: 0.5,
          details: [DETAIL],
        },
        FEUILLE_ENVOYEE,
      ),
    ).toEqual({
      kind: 'verdict-production',
      questionId: PRODUCTION,
      correcte: false,
      score: 0.5,
      details: [DETAIL],
      neSaitPas: false,
    });
  });

  it('QA-06 · fait d’un « je ne sais pas » envoyé un verdict à zéro qui ne marque aucune case', () => {
    expect(retourDeProduction(PRODUCTION, VERDICT_DU_NE_SAIT_PAS, NE_SAIT_PAS)).toEqual({
      kind: 'verdict-production',
      questionId: PRODUCTION,
      correcte: false,
      score: 0,
      details: [],
      neSaitPas: true,
    });
  });

  it('F-29 · traduit une tentative d’énigme avec son fragment, son reste et l’état servi des énigmes', () => {
    expect(retourDeTentative(PARCOURS, 'enigme-1', buildVerdictTentative())).toEqual({
      kind: 'tentative',
      parcoursId: PARCOURS,
      enigmeId: 'enigme-1',
      correcte: true,
      fragment: '7',
      tentativesRestantes: 9,
      ...buildEtatDesEnigmes(),
    });
  });

  it('porte le motif et le message d’un refus', () => {
    expect(retourDeRefus('tentatives-epuisees', 'Plus de tentative.')).toEqual({
      kind: 'refus',
      motif: 'tentatives-epuisees',
      message: 'Plus de tentative.',
    });
  });
});

describe('accumulation des retours par écran', () => {
  const verdict: RetourBrique = {
    kind: 'verdict-reponse',
    questionId: QUESTION,
    correcte: true,
    libelleConfusion: null,
  };
  const refus: RetourBrique = { kind: 'refus', motif: 'reseau', message: 'Coupure.' };

  it('rend la même carte, sans copie, quand il n’y a rien à ajouter', () => {
    const existants = new Map([[ECRAN, [verdict]]]);

    expect(ajouterRetours(existants, ECRAN, [])).toBe(existants);
  });

  it('empile les nouveaux retours derrière les anciens sans muter l’ancienne carte', () => {
    const existants = new Map([[ECRAN, [verdict]]]);

    const suite = ajouterRetours(existants, ECRAN, [refus]);

    expect(suite.get(ECRAN)).toEqual([verdict, refus]);
    expect(existants.get(ECRAN)).toEqual([verdict]);
  });

  it('crée l’entrée d’un écran encore inconnu', () => {
    expect(ajouterRetours(new Map(), ECRAN, [refus]).get(ECRAN)).toEqual([refus]);
  });

  it('F-37 · remplace le retour du même genre, garde les autres et ne mute pas l’ancienne carte', () => {
    const premiere: RetourBrique = { kind: 'machine-evaluee', sorties: buildSortiesMachine() };
    const seconde: RetourBrique = {
      kind: 'machine-evaluee',
      sorties: buildSortiesMachineATrenteAns(),
    };
    const existants = new Map([[ECRAN, [verdict, premiere, refus]]]);

    const suite = remplacerRetour(existants, ECRAN, seconde);

    expect(suite.get(ECRAN)).toEqual([verdict, refus, seconde]);
    expect(existants.get(ECRAN)).toEqual([verdict, premiere, refus]);
    expect(remplacerRetour(new Map(), ECRAN, seconde).get(ECRAN)).toEqual([seconde]);
  });

  it('rend l’objet identique quand l’écran ne porte aucun refus à retirer', () => {
    const existants = new Map([[ECRAN, [verdict]]]);

    expect(retirerLesRefus(existants, ECRAN)).toBe(existants);
    expect(retirerLesRefus(existants, 'ecran-inconnu')).toBe(existants);
  });

  it('retire les refus et ne garde que les verdicts', () => {
    const existants = new Map([[ECRAN, [verdict, refus]]]);

    const suite = retirerLesRefus(existants, ECRAN);

    expect(suite).not.toBe(existants);
    expect(suite.get(ECRAN)).toEqual([verdict]);
    expect(existants.get(ECRAN)).toEqual([verdict, refus]);
  });
});

describe('AC-33 : reconstruction des retours à la reprise', () => {
  const ecranDe = (identifiant: string): string | null =>
    identifiant === 'hors-deck' ? null : `ecran-de-${identifiant}`;

  const productionReprise = (
    overrides: Parameters<typeof reponseServie>[0],
  ): RetourBrique | undefined => {
    const etat = buildEtatParticipant({
      reponses: [reponseServie({ questionId: PRODUCTION, ...overrides })],
    });
    return retours(retoursDeLEtat(etat, ecranDe), `ecran-de-${PRODUCTION}`).at(0);
  };

  it('fait d’une réponse sans détail un verdict de réponse, et d’une réponse détaillée une production', () => {
    const etat = buildEtatParticipant({
      reponses: [
        reponseServie({ libelleConfusion: 'Confusion A' }),
        reponseServie({
          questionId: PRODUCTION,
          correcte: false,
          score: 0.5,
          details: [DETAIL],
          libelleConfusion: null,
        }),
      ],
    });

    const retours = retoursDeLEtat(etat, ecranDe);

    expect(retours.get(`ecran-de-${QUESTION}`)).toEqual([
      {
        kind: 'verdict-reponse',
        questionId: QUESTION,
        correcte: true,
        libelleConfusion: 'Confusion A',
        correction: SANS_RETOUR,
      },
      { kind: 'deja-repondu', questionId: QUESTION },
    ]);
    expect(retours.get(`ecran-de-${PRODUCTION}`)).toEqual([
      {
        kind: 'verdict-production',
        questionId: PRODUCTION,
        correcte: false,
        score: 0.5,
        details: [DETAIL],
        neSaitPas: false,
      },
      { kind: 'deja-repondu', questionId: PRODUCTION },
    ]);
  });

  it('LEC-2 · reprend le calcul et la leçon d’une production corrigée', () => {
    const production = productionReprise({
      details: [DETAIL],
      correcte: false,
      calcul: 'E2 × 1,05',
      lecon: 'Leçon',
    });

    expect(production).toEqual(
      jasmine.objectContaining({
        correction: { ...SANS_RETOUR, calcul: 'E2 × 1,05', lecon: 'Leçon' },
      }),
    );
  });

  it('QA-06 · reprend un « je ne sais pas » à une production comme le verdict envoyé en direct', () => {
    const production = productionReprise({ valeur: NE_SAIT_PAS, ...VERDICT_DU_NE_SAIT_PAS });

    expect([production]).toEqual([
      retourDeProduction(PRODUCTION, VERDICT_DU_NE_SAIT_PAS, NE_SAIT_PAS) ?? undefined,
    ]);
    expect(production).toEqual(
      jasmine.objectContaining({ kind: 'verdict-production', details: [], neSaitPas: true }),
    );
  });

  it('QA-12 · ne reprend d’une réponse au verdict retenu que sa marque « déjà répondu »', () => {
    const etat = buildEtatParticipant({
      reponses: [reponseServie({ correcte: null, libelleConfusion: null })],
    });

    expect(retoursDeLEtat(etat, ecranDe).get(`ecran-de-${QUESTION}`)).toEqual([
      { kind: 'deja-repondu', questionId: QUESTION },
    ]);
  });

  it('QA-12 · nomme les seules réponses dont le serveur retient encore le verdict', () => {
    const etat = buildEtatParticipant({
      reponses: [
        reponseServie({ correcte: null, libelleConfusion: null }),
        reponseServie({ questionId: PRODUCTION, correcte: false }),
      ],
    });

    expect(questionsAuVerdictRetenu(etat)).toEqual([QUESTION]);
  });

  it('QA-12 · ne pose que le verdict désormais servi d’une réponse retenue, sans autre marque', () => {
    const etat = buildEtatParticipant({
      reponses: [
        reponseServie({ correcte: false, libelleConfusion: 'Taux annuel divisé par 12' }),
        reponseServie({ questionId: PRODUCTION, correcte: true }),
        reponseServie({ questionId: PARCOURS, correcte: null }),
      ],
    });

    const { servies, retours } = verdictsServis(etat, new Set([QUESTION, PARCOURS]), ecranDe);

    expect(servies).toEqual([QUESTION]);
    expect([...retours]).toEqual([
      [
        `ecran-de-${QUESTION}`,
        [
          {
            kind: 'verdict-reponse',
            questionId: QUESTION,
            correcte: false,
            libelleConfusion: 'Taux annuel divisé par 12',
            correction: SANS_RETOUR,
          },
        ],
      ],
    ]);
  });

  it('remplace par zéro le score absent d’une production servie sans note', () => {
    const production = productionReprise({ score: null, details: [DETAIL] });

    expect(production).toEqual(jasmine.objectContaining({ kind: 'verdict-production', score: 0 }));
  });

  it('reconstruit la progression de chaque parcours d’énigmes, état servi compris', () => {
    const progression = buildProgressionDesEnigmes({
      parcoursId: PARCOURS,
      resolues: [{ enigmeId: 'enigme-1', fragment: '7' }],
      tentativesRestantes: { 'enigme-2': 10 },
      ...buildEtatDesEnigmes(),
    });
    const etat = buildEtatParticipant({ enigmes: [progression] });

    expect(retoursDeLEtat(etat, ecranDe).get(`ecran-de-${PARCOURS}`)).toEqual([
      { kind: 'progression-enigmes', ...progression },
    ]);
  });

  it('ne pose aucun retour pour une question dont l’écran est introuvable', () => {
    const etat = buildEtatParticipant({
      reponses: [reponseServie({ questionId: 'hors-deck' })],
      enigmes: [buildProgressionDesEnigmes({ parcoursId: 'hors-deck' })],
    });

    expect([...retoursDeLEtat(etat, ecranDe).keys()]).toEqual([]);
  });

  it('rend une carte vide pour un état sans réponse ni énigme', () => {
    expect(retoursDeLEtat(buildEtatParticipant(), ecranDe).size).toBe(0);
  });
});

describe('LEC-2 · retour d’une question corrigée', () => {
  const { secondEssaiJuste, leconServie, ...SERVI } = SANS_RETOUR;
  const CORRIGE = { ...SERVI, calcul: '80 × 1,2', lecon: 'Leçon : évolutions' };

  it('ne garde du verdict servi que son retour', () => {
    expect(retourServi({ ...CORRIGE, solution: 96 } as typeof CORRIGE)).toEqual(CORRIGE);
  });

  it('garde fausse la première réponse d’un second essai juste', () => {
    expect(
      retourDuSecondEssai(QUESTION, {
        reussite: true,
        libelleConfusion: null,
        correction: CORRIGE,
      }),
    ).toEqual({
      kind: 'verdict-reponse',
      questionId: QUESTION,
      correcte: false,
      libelleConfusion: null,
      correction: { ...CORRIGE, secondEssaiJuste: true, leconServie },
    });
  });

  it('n’ouvre que la leçon dont l’écran est servi, et laisse les autres retours intacts', () => {
    const verdict = retourDuSecondEssai(QUESTION, {
      reussite: secondEssaiJuste,
      libelleConfusion: null,
      correction: CORRIGE,
    });
    const refus = retourDeRefus('reseau', 'Coupure.');
    const retoursPoses = new Map([[ECRAN, [verdict, refus]]]);

    expect(avecLesLeconsServies(retoursPoses, new Set(['Autre leçon']))).toEqual(retoursPoses);
    expect(avecLesLeconsServies(retoursPoses, new Set(['Leçon : évolutions'])).get(ECRAN)).toEqual([
      jasmine.objectContaining({
        correction: { ...CORRIGE, secondEssaiJuste, leconServie: true },
      }),
      refus,
    ]);
  });
});

function retours(
  carte: ReadonlyMap<string, readonly RetourBrique[]>,
  ecran: string,
): readonly RetourBrique[] {
  const trouves = carte.get(ecran);
  if (trouves === undefined) {
    throw new Error(`aucun retour pose sur ${ecran}`);
  }
  return trouves;
}
