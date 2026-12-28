import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_DECIDEURS } from './hypotheses-decideurs';

export const IA_CONTREDIT_IA_DECIDEURS: NiveauDeFormation = {
  titre: TITRES['ia-contredit-ia-decideurs'],
  accroche: $localize`:@@icd.dec.accroche:Faire départager deux offres par une IA, lui demander de revoir sa réponse, lui glisser votre avis\u00a0: posez vos hypothèses sur cinq pratiques, lisez les études, puis faites contrôler le résumé d’un contrat.`,
  promesses: [
    $localize`:@@icd.dec.promesse.1:faire juger deux offres sans que leur ordre décide à votre place\u00a0;`,
    $localize`:@@icd.dec.promesse.2:faire contrôler une IA contre la pièce, et non contre elle-même\u00a0;`,
    $localize`:@@icd.dec.promesse.3:fixer le moment où une personne relit, avant de signer.`,
  ],
  hypotheses: HYPOTHESES_DECIDEURS,
  methode: {
    mode: $localize`:@@icd.dec.methode.mode:Remplacez ce qui est entre crochets, et joignez la pièce d’origine à la demande.`,
    aCopier: $localize`:@@icd.dec.methode.aCopier:Compare chaque phrase de ce résumé, fait par une autre IA, au texte de [la pièce] joint, et non à ce que tu sais en général.
Pour chaque écart, cite le passage de la pièce et la phrase du résumé qui le contredit.
Quand le résumé affirme une chose que la pièce ne dit pas, écris qu’elle est absente de la pièce, au lieu de la confirmer.
Si un écart touche [le prix, la durée, un montant de plus de …], [la personne qui relit] relit le passage avant la décision.`,
  },
  limites: [
    $localize`:@@icd.dec.limite.1:J’ai formulé ce modèle à partir de ces études\u00a0; aucune ne l’a testé tel quel.`,
    $localize`:@@icd.dec.limite.2:Les études portent sur des modèles et des tâches précis, à une date précise. Le vôtre peut réagir autrement.`,
    $localize`:@@icd.dec.limite.3:Elle ne remplace pas la lecture de la pièce par une personne, quand l’enjeu le demande.`,
  ],
};
