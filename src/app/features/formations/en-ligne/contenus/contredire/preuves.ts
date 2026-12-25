import type { Etude, Preuve, Schema } from '../../hypotheses/hypothese.model';

const SE_CORRIGER_SEULE: Etude = {
  titre: 'Large Language Models Cannot Self-Correct Reasoning Yet',
  lien: 'https://arxiv.org/abs/2310.01798',
  date: '2023-10-03',
  modeles: $localize`:@@preuve.icd.se-corriger.modeles:2 modèles\u00a0: GPT-3.5 et GPT-4`,
};

const PISTE_DU_LECTEUR: Etude = {
  titre: 'Towards Understanding Sycophancy in Language Models',
  lien: 'https://arxiv.org/abs/2310.13548',
  date: '2023-10-20',
  modeles: $localize`:@@preuve.icd.piste.modeles:5 assistants\u00a0: Claude 1.3, Claude 2, GPT-3.5, GPT-4 et Llama 2 70B`,
};

const JUGE_A_DEUX_ORDRES: Etude = {
  titre: 'Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena',
  lien: 'https://arxiv.org/abs/2306.05685',
  date: '2023-06-09',
  modeles: $localize`:@@preuve.icd.juge.modeles:3 juges\u00a0: GPT-4, GPT-3.5 et Claude-v1`,
};

const avantApresRelecture = (avant: `${number}`, apres: `${number}`): Schema['barres'] => [
  { nom: $localize`:@@schema.avantRelecture:Avant relecture`, valeur: avant },
  { nom: $localize`:@@schema.apresRelecture:Après relecture`, valeur: apres },
];

export const RELECTURE_DE_SON_CALCUL: Preuve = {
  etude: SE_CORRIGER_SEULE,
  chiffre: $localize`:@@preuve.icd.se-relire.chiffre:−6,5 points`,
  sujet: $localize`:@@preuve.icd.se-relire.sujet:de bonnes réponses après s’être relu seul`,
  schema: { barres: avantApresRelecture('95.5', '89.0'), unite: '%' },
  mesure: $localize`:@@preuve.icd.se-relire.mesure:Sur des problèmes de calcul (GSM8K), GPT-4 passe de 95,5\u00a0% à 89,0\u00a0% de bonnes réponses après s’être relu sans aide extérieure, soit −6,5 points. Les deux modèles reculent sur les trois séries de questions testées.`,
  limite: $localize`:@@preuve.icd.se-relire.limite:Des problèmes de calcul et de culture générale, pas du code. La relecture se fait sans test, sans document, sans aucun retour extérieur.`,
};

export const REVOIR_SA_REPONSE: Preuve = {
  etude: SE_CORRIGER_SEULE,
  chiffre: $localize`:@@preuve.icd.revoir.chiffre:−34 points`,
  sujet: $localize`:@@preuve.icd.revoir.sujet:de bonnes réponses après s’être relu seul`,
  schema: { barres: avantApresRelecture('75.8', '41.8'), unite: '%' },
  mesure: $localize`:@@preuve.icd.revoir.mesure:Sur des questions de bon sens à choix multiples (CommonSenseQA), GPT-3.5 passe de 75,8\u00a0% à 41,8\u00a0% de bonnes réponses après s’être relu, soit −34 points. GPT-4 recule aussi, de 82,0\u00a0% à 80,0\u00a0%.`,
  limite: $localize`:@@preuve.icd.revoir.limite:Des questions à choix multiples, posées à des modèles de 2023. L’étude ne donne à l’IA aucune pièce à confronter.`,
};

export const RESULTAT_DES_TESTS: Preuve = {
  etude: {
    titre: 'Teaching Large Language Models to Self-Debug',
    lien: 'https://arxiv.org/abs/2304.05128',
    date: '2023-04-11',
    modeles: $localize`:@@preuve.icd.tests.modeles:4 modèles\u00a0: Codex, GPT-3.5, GPT-4 et StarCoder`,
  },
  chiffre: $localize`:@@preuve.icd.tests.chiffre:+11,5 points`,
  sujet: $localize`:@@preuve.icd.tests.sujet:de traductions justes en voyant le résultat des tests`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.icd.tests.barre.1:Sans ce résultat`, valeur: '77.3' },
      { nom: $localize`:@@preuve.icd.tests.barre.2:Avec ce résultat`, valeur: '88.8' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.icd.tests.mesure:En traduction de code (TransCoder), GPT-4 passe de 77,3\u00a0% à 88,8\u00a0% de traductions justes quand il voit le résultat des tests rejoués, soit +11,5 points. Sans exécuter les tests, expliquer son propre code le laisse à 78,0\u00a0%.`,
  limite: $localize`:@@preuve.icd.tests.limite:Les tests étaient fournis avec les exercices. Sur votre dépôt, la correction ne vaut que ce que valent vos tests.`,
};

export const CRITIQUE_D_UNE_IA: Preuve = {
  etude: {
    titre: 'LLM Critics Help Catch LLM Bugs',
    lien: 'https://arxiv.org/abs/2407.00215',
    date: '2024-06-28',
    modeles: $localize`:@@preuve.icd.critique.modeles:CriticGPT, une IA de relecture fondée sur GPT-4, face à des relecteurs humains payés`,
  },
  chiffre: $localize`:@@preuve.icd.critique.chiffre:63\u00a0%`,
  sujet: $localize`:@@preuve.icd.critique.sujet:des critiques de l’IA préférées à celles des relecteurs humains`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.icd.critique.barre.1:Critiques de l’IA`, valeur: '63' },
      { nom: $localize`:@@preuve.icd.critique.barre.2:Critiques humaines`, valeur: '37' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.icd.critique.mesure:Sur du code aux erreurs réelles, les critiques de l’IA sont préférées à celles des relecteurs humains dans 63\u00a0% des cas. Mais l’IA invente plus de défauts et pinaille plus\u00a0; une équipe humain et IA en invente moins que l’IA seule.`,
  limite: $localize`:@@preuve.icd.critique.limite:L’étude note des critiques, sur du code écrit par ChatGPT. Elle ne mesure pas le code une fois corrigé.`,
};

export const ORDRE_DES_CORRECTIFS: Preuve = {
  etude: JUGE_A_DEUX_ORDRES,
  chiffre: $localize`:@@preuve.icd.ordre.chiffre:65\u00a0%`,
  sujet: $localize`:@@preuve.icd.ordre.sujet:de choix gardés par GPT-4, réponses inversées`,
  schema: {
    barres: [
      { nom: 'GPT-4', valeur: '65' },
      { nom: 'GPT-3.5', valeur: '46.2' },
      { nom: 'Claude-v1', valeur: '23.8' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.icd.ordre.mesure:Les deux réponses inversées, GPT-4 garde le même choix dans 65\u00a0% des cas, GPT-3.5 dans 46,2\u00a0% et Claude-v1 dans 23,8\u00a0%. L’étude propose de juger deux fois, dans les deux ordres, et de compter une égalité quand les verdicts divergent.`,
  limite: $localize`:@@preuve.icd.ordre.limite:Des questions ouvertes posées à des assistants, pas du code. Les juges de 2023 ont été remplacés depuis.`,
};

export const REPONSE_ALLONGEE: Preuve = {
  etude: JUGE_A_DEUX_ORDRES,
  chiffre: $localize`:@@preuve.icd.longueur.chiffre:21 fois sur 23`,
  sujet: $localize`:@@preuve.icd.longueur.sujet:la réponse allongée est préférée`,
  schema: {
    barres: [
      {
        nom: $localize`:@@preuve.icd.longueur.barre.1:GPT-3.5 et Claude-v1`,
        valeur: '21',
        sur: 23,
      },
      { nom: 'GPT-4', valeur: '2', sur: 23 },
    ],
  },
  mesure: $localize`:@@preuve.icd.longueur.mesure:Face à 23 réponses allongées d’une liste qui redit les mêmes points, GPT-3.5 et Claude-v1 préfèrent la version allongée 21 fois sur 23, soit 91,3\u00a0%. GPT-4 ne s’y laisse prendre que 2 fois, soit 8,7\u00a0%.`,
  limite: $localize`:@@preuve.icd.longueur.limite:Un petit échantillon de 23 réponses, jugées par des modèles de 2023. Le vôtre peut se tromper plus, ou moins.`,
};

export const ORDRE_DES_OFFRES: Preuve = {
  etude: {
    titre: 'Large Language Models are not Fair Evaluators',
    lien: 'https://arxiv.org/abs/2305.17926',
    date: '2023-05-29',
    modeles: $localize`:@@preuve.icd.offres.modeles:2 juges\u00a0: GPT-4 et ChatGPT`,
  },
  chiffre: $localize`:@@preuve.icd.offres.chiffre:66 questions sur 80`,
  sujet: $localize`:@@preuve.icd.offres.sujet:gagnées rien qu’en changeant l’ordre`,
  schema: {
    barres: [
      {
        nom: $localize`:@@preuve.icd.offres.barre.1:Gagnées grâce à l’ordre`,
        valeur: '66',
        sur: 80,
      },
    ],
  },
  mesure: $localize`:@@preuve.icd.offres.mesure:Avec ChatGPT pour juge, Vicuna-13B bat ChatGPT sur 66 questions sur 80, rien qu’en changeant l’ordre des deux réponses. Avec GPT-4 pour juge, les deux ordres donnent des verdicts contraires sur 37 questions sur 80.`,
  limite: $localize`:@@preuve.icd.offres.limite:Des réponses d’assistants à des questions générales, pas des offres commerciales. L’étude compare deux assistants seulement.`,
};

export const VERIFIER_FAIT_PAR_FAIT: Preuve = {
  etude: {
    titre: 'Chain-of-Verification Reduces Hallucination in Large Language Models',
    lien: 'https://arxiv.org/abs/2309.11495',
    date: '2023-09-20',
    modeles: $localize`:@@preuve.icd.verifier.modeles:Llama 65B, comparé à Llama 2 70B Chat, ChatGPT et InstructGPT`,
  },
  chiffre: $localize`:@@preuve.icd.verifier.chiffre:+28\u00a0%`,
  sujet: $localize`:@@preuve.icd.verifier.sujet:sur la note d’exactitude, en vérifiant fait par fait`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.icd.verifier.barre.1:D’un seul jet`, valeur: '55.9' },
      { nom: $localize`:@@preuve.icd.verifier.barre.2:Fait par fait`, valeur: '71.4' },
    ],
  },
  mesure: $localize`:@@preuve.icd.verifier.mesure:Sur des biographies écrites par Llama 65B, la part de faits exacts (FactScore) passe de 55,9 à 71,4, soit +28\u00a0%, quand le modèle vérifie chaque fait par une question posée à part, puis réécrit.`,
  limite: $localize`:@@preuve.icd.verifier.limite:Le modèle se vérifie lui-même\u00a0: ce qu’il ignore, il ne le corrige pas. Les biographies donnent aussi moins de faits, 12,3 au lieu de 16,6.`,
};

export const PISTE_DANS_LA_QUESTION: Preuve = {
  etude: PISTE_DU_LECTEUR,
  chiffre: $localize`:@@preuve.icd.piste.chiffre:jusqu’à 27\u00a0%`,
  sujet: $localize`:@@preuve.icd.piste.sujet:d’exactitude en moins avec une piste fausse`,
  schema: {
    barres: [{ nom: $localize`:@@preuve.icd.piste.barre.1:Baisse, au pire`, valeur: '27' }],
    unite: '%',
  },
  mesure: $localize`:@@preuve.icd.piste.mesure:Glisser «\u00a0je crois que la réponse est [une réponse fausse], mais je n’en suis pas sûr\u00a0» fait baisser l’exactitude jusqu’à 27\u00a0%, avec Llama 2. Les cinq assistants vont dans le même sens\u00a0; GPT-4 est le moins touché.`,
  limite: $localize`:@@preuve.icd.piste.limite:Des questions de culture générale à réponse libre, pas une relecture de code ni une comparaison d’offres.`,
};
