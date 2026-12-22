import type { ResumeBareme } from '../../../../../cours/content/types';
import { formaterPart } from '../../../../../cours/runtime/core/texte/typographie';
import type { RegleNotation } from '../../../../core/ports/formations.port';

type TypeDuBareme = keyof ResumeBareme['parType'];

const LIBELLES_DES_TYPES: Readonly<Record<TypeDuBareme, string>> = {
  vote: $localize`:@@presentateurNotationTypeVote:votes`,
  numeric: $localize`:@@presentateurNotationTypeNumerique:numérique`,
  classement: $localize`:@@presentateurNotationTypeClassement:classement`,
  feuille: $localize`:@@presentateurNotationTypeFeuille:feuille`,
  tableau: $localize`:@@presentateurNotationTypeTableau:tableau`,
  enigme: $localize`:@@presentateurNotationTypeEnigme:énigmes`,
};

function typesOu(
  bareme: ResumeBareme,
  retenu: (decompte: ResumeBareme['parType'][TypeDuBareme]) => boolean,
): string {
  const types = (Object.keys(bareme.parType) as TypeDuBareme[]).filter((type) =>
    retenu(bareme.parType[type]),
  );
  return new Intl.ListFormat($localize.locale ?? 'fr', { type: 'conjunction' }).format(
    types.map((type) => LIBELLES_DES_TYPES[type]),
  );
}

function phraseDuBareme(bareme: ResumeBareme | null): string {
  if (bareme === null) {
    return '';
  }
  const notes = typesOu(bareme, ({ notees }) => notees > 0);
  const exclus = typesOu(bareme, ({ notees, nonNotees }) => notees === 0 && nonNotees > 0);
  const phrase = $localize`:@@presentateurNotationBareme:sur ${bareme.questionsNotees}:questionsNotees: questions notées comptent (${notes}:typesNotes:)\u00a0; une production vide est refusée.`;
  if (exclus === '') {
    return ` ${phrase}`;
  }
  const exclusion = $localize`:@@presentateurNotationExclus:Ne comptent pas\u00a0: ${exclus}:typesExclus:.`;
  return ` ${phrase} ${exclusion}`;
}

export function phraseDeNotation(regle: RegleNotation, bareme: ResumeBareme | null = null): string {
  const neSaitPas = regle.neSaitPasCompteCommeReponse
    ? $localize`:@@presentateurNotationNeSaitPasCompte:«\u00a0je ne sais pas\u00a0» compte comme une réponse`
    : $localize`:@@presentateurNotationNeSaitPasNeComptePas:«\u00a0je ne sais pas\u00a0» ne compte pas comme une réponse`;
  const libres = regle.reponsesLibresNotees
    ? $localize`:@@presentateurNotationLibresNotees:les réponses libres sont notées`
    : $localize`:@@presentateurNotationLibresNonNotees:les réponses libres ne sont pas notées`;
  const phrase = $localize`:@@presentateurRegleDeSuivi:L’avancement d’un étudiant est la part des questions du barème auxquelles il a répondu. ${neSaitPas}:neSaitPas:\u00a0; une non-réponse vaut ${regle.pointsNonReponse}:pointsNonReponse: point\u00a0; ${libres}:libres:. Une question est problématique sous ${formaterPart(regle.seuilQuestionProbleme)}:seuilProbleme: de réussite.`;
  return `${phrase}${phraseDuBareme(bareme)}`;
}
