import type { NiveauDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_DECIDEURS } from './hypotheses-decideurs';

export const PROMPT_DECIDEURS: NiveauDeFormation = {
  titre: TITRES['prompt-decideurs'],
  accroche: $localize`:@@dec.accroche:Un guide de bonnes pratiques circule dans votre équipe, et personne n’a vérifié ce qu’il promet. Posez vos hypothèses sur six conseils courants, comparez-les aux études, puis réécrivez une demande qui compare trois devis.`,
  promesses: [
    $localize`:@@dec.promesse.1:choisir les conseils qui méritent leur place dans le guide de l’équipe\u00a0;`,
    $localize`:@@dec.promesse.2:demander à un prestataire la mesure qui se cache derrière sa promesse\u00a0;`,
    $localize`:@@dec.promesse.3:faire comparer des offres par une IA, avec des critères et des passages que vous pouvez contrôler.`,
  ],
  hypotheses: HYPOTHESES_DECIDEURS,
  methode: {
    mode: $localize`:@@dec.methode.mode:Remplacez ce qui est entre crochets. Avant de joindre un document, vérifiez que vous avez le droit de le confier à cet outil.`,
    aCopier: $localize`:@@dec.methode.aCopier:La décision à prendre\u00a0: [laquelle, par qui, pour quand]
Les critères, du plus important au moins important\u00a0: [1, 2, 3]
Les documents\u00a0: [un nom par document]

Rends un tableau\u00a0: une ligne par offre, une colonne par critère.
Pour chaque case, cite le passage du document. S’il n’y en a pas, écris «\u00a0non précisé\u00a0».
Ajoute la question à poser à chaque fournisseur.
Termine par ta recommandation en deux phrases. La décision reste la mienne.`,
  },
  limites: [
    $localize`:@@dec.limite.1:J’ai formulé ce modèle à partir de ces études\u00a0; aucune ne l’a testé tel quel.`,
    $localize`:@@dec.limite.2:Les études citées portent sur des modèles précis, à une date précise. Essayez avec le vôtre avant d’en faire une règle d’équipe.`,
    $localize`:@@dec.limite.3:Un passage cité peut être mal lu ou sorti de son contexte. Ouvrez le document avant de signer.`,
  ],
};
