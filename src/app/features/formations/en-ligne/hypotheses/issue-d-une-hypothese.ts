import type { Intervalle, IssueDUneHypothese, Hypothese } from './hypothese.model';

const valeurEnClair = (valeur: number, unite: string): string =>
  unite === '%'
    ? $localize`:@@hypothese.pourcentage:${valeur}:valeur:\u00a0%`
    : `${valeur}\u00a0${unite}`;

export function intervalleEnClair({ min, max }: Intervalle, unite: string): string {
  const fin = valeurEnClair(max, unite);
  return min === max ? fin : $localize`:@@hypothese.intervalle:de ${min}:min: à ${fin}:max:`;
}

export function reponseEnClair(hypothese: Hypothese, reponse: readonly number[]): string {
  if (hypothese.forme === 'curseur') {
    return valeurEnClair(reponse[0], hypothese.curseur.unite);
  }
  const choix = hypothese.questions.map(({ options }, rang) => options[reponse[rang]].nom);
  if (choix.length === 1) {
    return choix[0];
  }
  const [une, autre] = hypothese.questions.map(
    ({ intitule }, rang) => `${intitule} ${choix[rang]}`,
  );
  return $localize`:@@hypothese.deux-reponses:${une}:une:\u00a0; ${autre}:autre:`;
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
