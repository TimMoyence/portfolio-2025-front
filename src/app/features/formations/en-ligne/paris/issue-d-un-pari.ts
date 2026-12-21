import type { Intervalle, IssueDUnPari, Pari } from './pari.model';

const valeurEnClair = (valeur: number, unite: string): string =>
  unite === '%'
    ? $localize`:@@pari.pourcentage:${valeur}:valeur:\u00a0%`
    : `${valeur}\u00a0${unite}`;

export function intervalleEnClair({ min, max }: Intervalle, unite: string): string {
  const fin = valeurEnClair(max, unite);
  return min === max ? fin : $localize`:@@pari.intervalle:de ${min}:min: à ${fin}:max:`;
}

export function reponseEnClair(pari: Pari, reponse: readonly number[]): string {
  if (pari.forme === 'curseur') {
    return valeurEnClair(reponse[0], pari.curseur.unite);
  }
  const choix = pari.questions.map(({ options }, rang) => options[reponse[rang]].nom);
  if (choix.length === 1) {
    return choix[0];
  }
  const [une, autre] = pari.questions.map(({ intitule }, rang) => `${intitule} ${choix[rang]}`);
  return $localize`:@@pari.deux-reponses:${une}:une:\u00a0; ${autre}:autre:`;
}

export function pariARefaire(pari: Pari): Pari {
  const { situation, echange, piece } = pari.refaire;
  return pari.forme === 'curseur'
    ? { ...pari, situation, echange, piece, curseur: pari.refaire.curseur }
    : { ...pari, situation, echange, piece, questions: pari.refaire.questions };
}

export function issueDuPari(pari: Pari, reponse: readonly number[]): IssueDUnPari {
  const rejointLaMesure =
    pari.forme === 'curseur'
      ? reponse[0] >= pari.curseur.accepte.min && reponse[0] <= pari.curseur.accepte.max
      : pari.questions.every(({ juste }, rang) => reponse[rang] === juste);
  return rejointLaMesure ? 'confirme' : 'dementi';
}
