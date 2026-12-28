import type {
  BilanEtudiantResponseDto,
  QuestionDuBilanResponseDto,
} from '../../../../../contrat/types.gen';
import { texte } from '../../core/texte/i18n';

export interface LigneDuBilan {
  readonly libelle: string;
  readonly texte: string;
}

export interface QuestionAffichee extends Pick<
  QuestionDuBilanResponseDto,
  'questionId' | 'enonce' | 'mention'
> {
  readonly lignes: readonly LigneDuBilan[];
}

export interface RubriqueDuBilan {
  readonly marque: string;
  readonly titre: string;
  readonly questions: readonly QuestionAffichee[];
}

const RUBRIQUES = [
  ['bilan-a-revoir', 'aRevoir'],
  ['bilan-a-venir', 'aVenir'],
  ['bilan-acquis', 'acquis'],
  ['bilan-sans-reponse', 'sansReponse'],
] as const;

const LIGNES = [
  ['bilan-reponse', 'bonneReponse'],
  ['bilan-calcul', 'calcul'],
  ['bilan-lecon', 'lecon'],
] as const;

export function rubriquesDuBilan(bilan: BilanEtudiantResponseDto): readonly RubriqueDuBilan[] {
  return RUBRIQUES.filter(([, rubrique]) => bilan[rubrique].length > 0).map(
    ([marque, rubrique]) => ({
      marque,
      titre: texte(marque),
      questions: bilan[rubrique].map((question) => ({
        questionId: question.questionId,
        enonce: question.enonce,
        mention: question.mention,
        lignes: LIGNES.flatMap(([cle, champ]) => {
          const servi = question[champ];
          return servi === null ? [] : [{ libelle: texte(cle), texte: servi }];
        }),
      })),
    }),
  );
}
