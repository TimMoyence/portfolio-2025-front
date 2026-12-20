import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { PARIS_GRAND_PUBLIC } from './paris-grand-public';

export const PROMPT_GRAND_PUBLIC: NiveauDeFormation = {
  titre: TITRES['prompt-grand-public'],
  accroche: $localize`:@@gp.accroche:Jouer l’expert, promettre un pourboire, écrire « réfléchis bien » : ces habitudes circulent partout. Pariez sur chacune, lisez ce qu’une étude a mesuré, puis réécrivez une demande du quotidien.`,
  promesses: [
    $localize`:@@gp.promesse.1:trier six habitudes connues, étude à l’appui, au lieu de les croire sur parole ;`,
    $localize`:@@gp.promesse.2:lire une étude avec ses limites : quels modèles, quelle date, quelles questions ;`,
    $localize`:@@gp.promesse.3:réécrire une demande pour obtenir une réponse que vous pouvez utiliser.`,
  ],
  paris: PARIS_GRAND_PUBLIC,
  methode: {
    mode: $localize`:@@gp.methode.mode:Remplacez ce qui est entre crochets, et effacez les lignes dont vous n’avez pas besoin.`,
    aCopier: $localize`:@@gp.methode.aCopier:Ce que je veux : [le résultat, et ce qu’il doit obtenir]
Pour qui : [la personne qui le lira, et votre lien avec elle]
Ce que tu dois savoir : [les faits, les dates, ce qui a déjà été essayé]
La forme : [longueur, ton, plan]

S’il te manque une information, pose-moi la question avant de répondre. N’invente rien.`,
  },
  limites: [
    $localize`:@@gp.limite.1:J’ai formulé ce modèle à partir de ces études ; aucune ne l’a testé tel quel.`,
    $localize`:@@gp.limite.2:Les études citées portent sur des modèles précis, à une date précise. Le vôtre peut réagir autrement.`,
    $localize`:@@gp.limite.3:Il ne vérifie pas la réponse. Une date, un montant ou une loi se contrôlent à la source.`,
  ],
};
