import type { SubmitAnswerResponseDto } from '../../../../contrat/types.gen';
import type { EtatParticipant } from '../../../cours/content/types';

type ReponseRelue = EtatParticipant['reponses'][number];

const SANS_CORRECTION = {
  indice: null,
  secondEssaiOuvert: false,
  calcul: null,
  bonneReponse: null,
  lecon: null,
};

export const SANS_RETOUR = { ...SANS_CORRECTION, secondEssaiJuste: null, leconServie: false };

export function buildVerdictServi(
  overrides: Partial<SubmitAnswerResponseDto> = {},
): SubmitAnswerResponseDto {
  return {
    correcte: true,
    misconception: null,
    libelleConfusion: null,
    ...SANS_CORRECTION,
    ...overrides,
  };
}

export function buildReponseRelue(overrides: Partial<ReponseRelue> = {}): ReponseRelue {
  return {
    questionId: 'q1',
    valeur: 0.2,
    correcte: true,
    score: null,
    details: null,
    libelleConfusion: null,
    secondEssai: null,
    ...SANS_CORRECTION,
    ...overrides,
  };
}
