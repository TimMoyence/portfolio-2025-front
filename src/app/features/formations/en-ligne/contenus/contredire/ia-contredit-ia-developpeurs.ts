import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_DEVELOPPEURS } from './hypotheses-developpeurs';

export const IA_CONTREDIT_IA_DEVELOPPEURS: NiveauDeFormation = {
  titre: TITRES['ia-contredit-ia-developpeurs'],
  accroche: $localize`:@@icd.dev.accroche:Faire relire le code d’une IA par une autre, lui demander de se corriger, la laisser départager deux correctifs\u00a0: posez vos hypothèses sur cinq pratiques, lisez les études, puis réécrivez une demande de relecture.`,
  promesses: [
    $localize`:@@icd.dev.promesse.1:donner à l’IA un retour extérieur, plutôt que de lui demander de se relire\u00a0;`,
    $localize`:@@icd.dev.promesse.2:exiger une preuve rejouable pour chaque défaut annoncé\u00a0;`,
    $localize`:@@icd.dev.promesse.3:garder la décision quand une IA juge le travail d’une autre.`,
  ],
  hypotheses: HYPOTHESES_DEVELOPPEURS,
  methode: {
    mode: $localize`:@@icd.dev.methode.mode:Collez cette demande sous le code à relire. Elle convient à une IA qui peut lancer vos tests.`,
    aCopier: $localize`:@@icd.dev.methode.aCopier:Relis ce code, écrit par une autre IA, et liste ses défauts avant de modifier quoi que ce soit.
Pour chaque défaut\u00a0: la ligne concernée, et un test qui échoue à cause de lui, avec la commande lancée et sa sortie.
Donne à part les remarques de style.
Si tu ne trouves aucun défaut prouvé, dis-le, sans en chercher d’autres.
Ne modifie pas le code\u00a0: je lance chaque test, et je ne retiens que les défauts dont le test échoue chez moi.`,
  },
  limites: [
    $localize`:@@icd.dev.limite.1:J’ai formulé ce modèle à partir de ces études\u00a0; aucune ne l’a testé tel quel.`,
    $localize`:@@icd.dev.limite.2:Les études portent sur des modèles et des tâches précis, à une date précise. Le vôtre peut réagir autrement.`,
    $localize`:@@icd.dev.limite.3:Un test qui échoue prouve un défaut. Un test qui passe ne prouve pas qu’il n’en reste aucun.`,
  ],
};
