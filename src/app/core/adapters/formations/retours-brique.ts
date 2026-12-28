import type { EtatParticipant } from '../../../../cours/content/types';
import type {
  MotifRefusReponse,
  RetourBrique,
  RetourServi,
  VerdictProduction,
  VerdictReponse,
  VerdictTentative,
} from '../../ports/formations.port';

type RetoursParEcran = ReadonlyMap<string, readonly RetourBrique[]>;

export function retourServi({
  indice,
  secondEssaiOuvert,
  calcul,
  bonneReponse,
  lecon,
}: RetourServi): RetourServi {
  return { indice, secondEssaiOuvert, calcul, bonneReponse, lecon };
}

export function retourDeReponse(questionId: string, verdict: VerdictReponse): RetourBrique | null {
  if (verdict.reussite === null) {
    return null;
  }
  return {
    kind: 'verdict-reponse',
    questionId,
    correcte: verdict.reussite,
    libelleConfusion: verdict.libelleConfusion,
    ...correctionDe(verdict.correction),
  };
}

function correctionDe(
  retour: RetourServi | undefined,
  secondEssaiJuste: boolean | null = null,
): Pick<Extract<RetourBrique, { kind: 'verdict-reponse' }>, 'correction'> {
  return retour === undefined
    ? {}
    : { correction: { ...retourServi(retour), secondEssaiJuste, leconServie: false } };
}

export function retourDuSecondEssai(questionId: string, verdict: VerdictReponse): RetourBrique {
  return {
    kind: 'verdict-reponse',
    questionId,
    correcte: false,
    libelleConfusion: verdict.libelleConfusion,
    ...correctionDe(verdict.correction, verdict.reussite),
  };
}

export function avecLesLeconsServies(
  retours: RetoursParEcran,
  titresServis: ReadonlySet<string>,
  essaisEnFile: ReadonlySet<string> = new Set(),
): RetoursParEcran {
  return new Map(
    [...retours].map(([screenId, lot]) => [
      screenId,
      lot.map((retour) => {
        if (retour.kind !== 'verdict-reponse' && retour.kind !== 'verdict-production') {
          return retour;
        }
        const { correction, questionId } = retour;
        return correction === undefined
          ? retour
          : {
              ...retour,
              correction: {
                ...correction,
                leconServie: correction.lecon !== null && titresServis.has(correction.lecon),
                secondEssaiOuvert: correction.secondEssaiOuvert && !essaisEnFile.has(questionId),
              },
            };
      }),
    ]),
  );
}

export function retourDeProduction(
  questionId: string,
  verdict: Pick<VerdictProduction, 'correcte' | 'score' | 'details'> &
    Partial<Pick<VerdictProduction, 'calcul' | 'bonneReponse' | 'lecon'>>,
  envoyee: EtatParticipant['reponses'][number]['valeur'],
): RetourBrique | null {
  const { correcte, score, details } = verdict;
  if (correcte === null || score === null || details === null) {
    return null;
  }
  const neSaitPas = typeof envoyee === 'object' && 'neSaitPas' in envoyee;
  return {
    kind: 'verdict-production',
    questionId,
    correcte,
    score,
    details: neSaitPas ? [] : details,
    neSaitPas,
    ...correctionDe(
      verdict.calcul == null && verdict.bonneReponse == null && verdict.lecon == null
        ? undefined
        : {
            indice: null,
            secondEssaiOuvert: false,
            calcul: verdict.calcul ?? null,
            bonneReponse: verdict.bonneReponse ?? null,
            lecon: verdict.lecon ?? null,
          },
    ),
  };
}

export function retourDeTentative(
  parcoursId: string,
  enigmeId: string,
  verdict: VerdictTentative,
): RetourBrique {
  return {
    kind: 'tentative',
    parcoursId,
    enigmeId,
    correcte: verdict.correcte,
    fragment: verdict.fragment,
    tentativesRestantes: verdict.tentativesRestantes,
    etats: verdict.etats,
    enigmeOuverte: verdict.enigmeOuverte,
    acheve: verdict.acheve,
  };
}

export function retourDeRefus(motif: MotifRefusReponse, message: string): RetourBrique {
  return { kind: 'refus', motif, message };
}

function verdictRepris(reponse: EtatParticipant['reponses'][number]): readonly RetourBrique[] {
  const { questionId, correcte, details, libelleConfusion } = reponse;
  if (details === null) {
    const verdict = { reussite: correcte, libelleConfusion, correction: retourServi(reponse) };
    if (reponse.secondEssai !== null && correcte !== null) {
      return [
        retourDuSecondEssai(questionId, { ...verdict, reussite: reponse.secondEssai.correcte }),
      ];
    }
    const retour = retourDeReponse(questionId, verdict);
    return retour === null ? [] : [retour];
  }
  const retour = retourDeProduction(
    questionId,
    { ...retourServi(reponse), correcte, score: reponse.score ?? 0, details },
    reponse.valeur,
  );
  return retour === null ? [] : [retour];
}

function retoursDesReponses(etat: EtatParticipant): { id: string; retours: RetourBrique[] }[] {
  return etat.reponses.map((reponse) => ({
    id: reponse.questionId,
    retours: [...verdictRepris(reponse), { kind: 'deja-repondu', questionId: reponse.questionId }],
  }));
}

function retoursDesEnigmes(etat: EtatParticipant): { id: string; retours: RetourBrique[] }[] {
  return etat.enigmes.map((parcours) => ({
    id: parcours.parcoursId,
    retours: [{ kind: 'progression-enigmes', ...parcours }],
  }));
}

export function ajouterRetours(
  existants: RetoursParEcran,
  screenId: string,
  nouveaux: readonly RetourBrique[],
): RetoursParEcran {
  if (nouveaux.length === 0) {
    return existants;
  }
  const suite = new Map(existants);
  suite.set(screenId, [...(existants.get(screenId) ?? []), ...nouveaux]);
  return suite;
}

export function remplacerRetour(
  existants: RetoursParEcran,
  screenId: string,
  nouveau: RetourBrique,
): RetoursParEcran {
  const suite = new Map(existants);
  suite.set(screenId, [
    ...(existants.get(screenId) ?? []).filter((retour) => retour.kind !== nouveau.kind),
    nouveau,
  ]);
  return suite;
}

export function retirerLesRefus(existants: RetoursParEcran, screenId: string): RetoursParEcran {
  const retours = existants.get(screenId) ?? [];
  if (!retours.some((retour) => retour.kind === 'refus')) {
    return existants;
  }
  const suite = new Map(existants);
  suite.set(
    screenId,
    retours.filter((retour) => retour.kind !== 'refus'),
  );
  return suite;
}

export function questionsAuVerdictRetenu(etat: EtatParticipant): readonly string[] {
  return etat.reponses
    .filter(({ correcte }) => correcte === null)
    .map(({ questionId }) => questionId);
}

export function verdictsServis(
  etat: EtatParticipant,
  retenues: ReadonlySet<string>,
  ecranDe: (identifiant: string) => string | null,
): { readonly servies: readonly string[]; readonly retours: RetoursParEcran } {
  const reponses = etat.reponses.filter(
    ({ questionId, correcte }) => correcte !== null && retenues.has(questionId),
  );
  let retours: RetoursParEcran = new Map();
  for (const reponse of reponses) {
    const screenId = ecranDe(reponse.questionId);
    if (screenId !== null) {
      retours = ajouterRetours(retours, screenId, verdictRepris(reponse));
    }
  }
  return { servies: reponses.map(({ questionId }) => questionId), retours };
}

export function retoursDeLEtat(
  etat: EtatParticipant,
  ecranDe: (identifiant: string) => string | null,
): RetoursParEcran {
  let retours: RetoursParEcran = new Map();
  for (const { id, retours: lot } of [...retoursDesReponses(etat), ...retoursDesEnigmes(etat)]) {
    const screenId = ecranDe(id);
    if (screenId !== null) {
      retours = ajouterRetours(retours, screenId, lot);
    }
  }
  return retours;
}
