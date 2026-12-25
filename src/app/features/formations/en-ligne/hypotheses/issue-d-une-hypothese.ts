import type { Intervalle, IssueDUneHypothese, Hypothese } from './hypothese.model';

export const valeurEnClair = (valeur: number | string, unite: string): string =>
  unite === '%'
    ? $localize`:@@hypothese.pourcentage:${valeur}:valeur:\u00a0%`
    : `${valeur}\u00a0${unite}`;

export const bornesEnClair = (min: number | string, fin: string): string =>
  $localize`:@@hypothese.intervalle:de ${min}:min: à ${fin}:max:`;

export function intervalleEnClair({ min, max }: Intervalle, unite: string): string {
  const fin = valeurEnClair(max, unite);
  return min === max ? fin : bornesEnClair(min, fin);
}

const enUnePhrase = (reponses: readonly string[]): string => {
  const [une, autre] = reponses;
  return reponses.length === 1
    ? une
    : $localize`:@@hypothese.deux-reponses:${une}:une:\u00a0; ${autre}:autre:`;
};

export function choixEnClair(hypothese: Hypothese, reponse: readonly number[]): string {
  return hypothese.forme === 'curseur'
    ? valeurEnClair(reponse[0], hypothese.curseur.unite)
    : enUnePhrase(hypothese.questions.map(({ options }, rang) => options[reponse[rang]].nom));
}

export function reponseEnClair(hypothese: Hypothese, reponse: readonly number[]): string {
  if (hypothese.forme === 'curseur' || hypothese.questions.length === 1) {
    return choixEnClair(hypothese, reponse);
  }
  return enUnePhrase(
    hypothese.questions.map(
      ({ intitule, options }, rang) => `${intitule} ${options[reponse[rang]].nom}`,
    ),
  );
}

export function hypotheseARefaire(hypothese: Hypothese): Hypothese {
  const { situation, echange, piece } = hypothese.refaire;
  return hypothese.forme === 'curseur'
    ? { ...hypothese, situation, echange, piece, curseur: hypothese.refaire.curseur }
    : { ...hypothese, situation, echange, piece, questions: hypothese.refaire.questions };
}

export function issueDeLHypothese(
  hypothese: Hypothese,
  reponse: readonly number[],
): IssueDUneHypothese {
  const rejointLaMesure =
    hypothese.forme === 'curseur'
      ? reponse[0] >= hypothese.curseur.accepte.min && reponse[0] <= hypothese.curseur.accepte.max
      : hypothese.questions.every(({ juste }, rang) => reponse[rang] === juste);
  return rejointLaMesure ? 'confirme' : 'dementi';
}
