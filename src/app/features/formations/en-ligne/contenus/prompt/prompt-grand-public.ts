import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_GRAND_PUBLIC } from './hypotheses-grand-public';

export const PROMPT_GRAND_PUBLIC: NiveauDeFormation = {
  titre: TITRES['prompt-grand-public'],
  accroche: $localize`:@@gp.accroche:Jouer l’expert, promettre un pourboire, écrire «\u00a0réfléchis bien\u00a0»\u00a0: ces habitudes circulent partout. Posez une hypothèse sur chacune, lisez ce qu’une étude a mesuré, puis réécrivez une demande du quotidien.`,
  promesses: [
    $localize`:@@gp.promesse.1:trier six habitudes connues, étude à l’appui, au lieu de les croire sur parole\u00a0;`,
    $localize`:@@gp.promesse.2:lire une étude avec ses limites\u00a0: quels modèles, quelle date, quelles questions\u00a0;`,
    $localize`:@@gp.promesse.3:réécrire une demande pour obtenir une réponse que vous pouvez utiliser.`,
  ],
  hypotheses: HYPOTHESES_GRAND_PUBLIC,
  methode: {
    mode: $localize`:@@gp.methode.mode:Remplacez ce qui est entre crochets, et effacez les lignes dont vous n’avez pas besoin.`,
    aCopier: $localize`:@@gp.methode.aCopier:Ce que je veux\u00a0: [le résultat, et ce qu’il doit obtenir]
Pour qui\u00a0: [la personne qui le lira, et votre lien avec elle]
Ce que tu dois savoir\u00a0: [les faits, les dates, ce qui a déjà été essayé]
La forme\u00a0: [longueur, ton, plan]

S’il te manque une information, pose-moi la question avant de répondre. N’invente rien.`,
  },
  limites: [
    $localize`:@@gp.limite.1:J’ai formulé ce modèle à partir de ces études\u00a0; aucune ne l’a testé tel quel.`,
    $localize`:@@gp.limite.2:Les études citées portent sur des modèles précis, à une date précise. Le vôtre peut réagir autrement.`,
    $localize`:@@gp.limite.3:Il ne vérifie pas la réponse. Une date, un montant ou une loi se contrôlent à la source.`,
  ],
};
