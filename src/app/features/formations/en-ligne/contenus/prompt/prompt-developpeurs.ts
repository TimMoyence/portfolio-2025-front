import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_DEVELOPPEURS } from './hypotheses-developpeurs';

export const PROMPT_DEVELOPPEURS: NiveauDeFormation = {
  titre: TITRES['prompt-developpeurs'],
  accroche: $localize`:@@dev.accroche:«\u00a0Fini quand les tests passent\u00a0», un AGENTS.md soigné, plusieurs approches avant de coder\u00a0: posez vos hypothèses sur cinq conseils donnés à propos des agents de code, lisez les études, puis réécrivez une demande de correction.`,
  promesses: [
    $localize`:@@dev.promesse.1:écrire une condition de fin qui s’observe dans le produit\u00a0;`,
    $localize`:@@dev.promesse.2:choisir ce que vous dites à l’agent, et ce que vous le laissez trouver dans le dépôt\u00a0;`,
    $localize`:@@dev.promesse.3:réclamer une preuve que vous pouvez rejouer.`,
  ],
  hypotheses: HYPOTHESES_DEVELOPPEURS,
  methode: {
    mode: $localize`:@@dev.methode.mode:Remplacez ce qui est entre crochets. Cette demande convient à un agent qui lit votre dépôt et lance des commandes.`,
    aCopier: $localize`:@@dev.methode.aCopier:Le problème\u00a0: [ce que le produit fait] au lieu de [ce qu’il doit faire].
Exemple\u00a0: [entrée] → [sortie attendue]. Aujourd’hui\u00a0: [sortie obtenue].
Ne touche pas à\u00a0: [fichiers, comportements, interfaces].
C’est fini quand\u00a0: [ce que l’on observe dans le produit].

Montre-moi la commande lancée, sa sortie, et l’endroit du produit qui appelle ton code.
Ce que le dépôt ne dit pas, demande-le-moi avant de coder.`,
  },
  limites: [
    $localize`:@@dev.limite.1:J’ai formulé ce modèle à partir de ces études\u00a0; aucune ne l’a testé tel quel.`,
    $localize`:@@dev.limite.2:Les études citées portent sur des agents et des modèles précis, à une date précise. Le vôtre peut réagir autrement.`,
    $localize`:@@dev.limite.3:Elle ne remplace pas la relecture. L’agent peut montrer une sortie juste et avoir changé autre chose.`,
  ],
};
