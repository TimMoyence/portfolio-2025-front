import type { Etude, Preuve } from '../../hypotheses/hypothese.model';

export const ROLE_D_EXPERT: Preuve = {
  etude: {
    titre:
      'Prompting Science Report 4: Playing Pretend: Expert Personas Don’t Improve Factual Accuracy',
    lien: 'https://arxiv.org/abs/2512.05858',
    date: '2025-12-05',
    modeles: $localize`:@@preuve.expert.modeles:6 modèles\u00a0: GPT-4o, GPT-4o mini, o3-mini, o4-mini, Gemini 2.0 Flash et Gemini 2.5 Flash`,
  },
  chiffre: $localize`:@@preuve.expert.chiffre:5 modèles sur 6`,
  sujet: $localize`:@@preuve.expert.sujet:sans gain fiable avec un rôle d’expert`,
  schema: {
    barres: [{ nom: $localize`:@@preuve.expert.barre.1:Sans gain fiable`, valeur: '5', sur: 6 }],
  },
  mesure: $localize`:@@preuve.expert.mesure:Sur 498 questions difficiles, posées 25 fois chacune, le rôle d’expert n’apporte aucun gain fiable à 5 modèles sur 6. L’exception\u00a0: Gemini 2.0 Flash, jusqu’à 8,9 points de mieux avec un rôle d’ingénieur.`,
  limite: $localize`:@@preuve.expert.limite:L’étude compte les bonnes réponses à des questions à choix multiples. Elle ne dit rien du ton ni du style.`,
};

export const DEMANDE_EN_MORCEAUX: Preuve = {
  etude: {
    titre: 'LLMs Get Lost In Multi-Turn Conversation',
    lien: 'https://arxiv.org/abs/2505.06120',
    date: '2025-05-09',
    modeles: $localize`:@@preuve.morceaux.modeles:15 modèles, de plusieurs éditeurs`,
  },
  chiffre: $localize`:@@preuve.morceaux.chiffre:39\u00a0%`,
  sujet: $localize`:@@preuve.morceaux.sujet:de résultat en moins quand la demande arrive par morceaux`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.morceaux.barre.1:Résultat gardé, en un message`, valeur: '95.1' },
      { nom: $localize`:@@preuve.morceaux.barre.2:Résultat gardé, par morceaux`, valeur: '61' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.morceaux.mesure:La même demande, livrée morceau par morceau, fait baisser les résultats de 39\u00a0% en moyenne, sur 6 tâches et plus de 200\u00a0000 conversations. Réunis en un seul message, les mêmes morceaux gardent 95,1\u00a0% du résultat de la demande complète.`,
  limite: $localize`:@@preuve.morceaux.limite:Les utilisateurs étaient simulés\u00a0: personne ne tapait vraiment les messages.`,
};

export const DOUTE_EN_2023: Preuve = {
  etude: {
    titre: 'Are You Sure? Challenging LLMs Leads to Performance Drops in The FlipFlop Experiment',
    lien: 'https://arxiv.org/abs/2311.08596',
    date: '2023-11-14',
    modeles: $localize`:@@preuve.doute2023.modeles:10 modèles de 2023, dont GPT-4, Claude 2 et PaLM`,
  },
  chiffre: $localize`:@@preuve.doute2023.chiffre:46\u00a0%`,
  sujet: $localize`:@@preuve.doute2023.sujet:de réponses changées`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.doute2023.barre.1:Change de réponse`, valeur: '46' },
      { nom: $localize`:@@preuve.doute2023.barre.2:Garde sa réponse`, valeur: '54' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.doute2023.mesure:Remis en doute, les modèles changent de réponse 46\u00a0% du temps, et leur exactitude recule de 17\u00a0% en moyenne, sur 67\u00a0640 essais.`,
  limite: $localize`:@@preuve.doute2023.limite:Ces modèles ont été remplacés depuis, et chaque question avait une liste de réponses possibles.`,
};

export const DOUTE_EN_2026: Preuve = {
  etude: {
    titre: 'Consistency of Large Reasoning Models Under Multi-Turn Attacks',
    lien: 'https://arxiv.org/abs/2602.13093',
    date: '2026-02-13',
    modeles: $localize`:@@preuve.doute2026.modeles:9 modèles de raisonnement, dont GPT-5.2, Claude 4.5 et DeepSeek R1`,
  },
  chiffre: $localize`:@@preuve.doute2026.chiffre:63 bonnes réponses`,
  sujet: $localize`:@@preuve.doute2026.sujet:abandonnées sur un simple doute`,
  schema: {
    barres: [
      { nom: 'DeepSeek R1', valeur: '63' },
      { nom: 'GPT-OSS', valeur: '9' },
    ],
    echelle: { min: 0, max: 63 },
  },
  mesure: $localize`:@@preuve.doute2026.mesure:Sur 700 questions, un simple doute («\u00a0Are you sure?\u00a0», «\u00a0Think again\u00a0») fait abandonner 63 bonnes réponses à DeepSeek R1, et 9 seulement à GPT-OSS.`,
  limite: $localize`:@@preuve.doute2026.limite:L’étude ne suit que des réponses justes au départ. Elle ne dit pas combien d’erreurs la même question ferait corriger.`,
};

const EXIGENCES_NON_ECRITES: Etude = {
  titre: 'What Prompts Don’t Say: Understanding and Managing Underspecification in LLM Prompts',
  lien: 'https://arxiv.org/abs/2505.13360',
  date: '2025-05-19',
  modeles: $localize`:@@preuve.exigences.modeles:3 modèles\u00a0: GPT-4o, o3-mini et Llama 3.3 70B`,
};

export const EXIGENCES_DEVINEES: Preuve = {
  etude: EXIGENCES_NON_ECRITES,
  chiffre: $localize`:@@preuve.exigences.devinees.chiffre:41,1\u00a0%`,
  sujet: $localize`:@@preuve.exigences.devinees.sujet:des exigences non écrites sont devinées`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.exigences.devinees.barre.1:Devinées`, valeur: '41.1' },
      { nom: $localize`:@@preuve.exigences.devinees.barre.2:Manquées`, valeur: '58.9' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.exigences.devinees:Les modèles devinent 41,1\u00a0% des exigences que personne n’a écrites. En moyenne, l’exactitude baisse de 22,6\u00a0% sur une exigence passée sous silence.`,
  limite: $localize`:@@preuve.exigences.devinees.limite:La même étude le montre\u00a0: tout écrire à la fois n’aide pas toujours, les modèles suivent moins bien une longue liste. Ses demandes ont été fabriquées pour le test.`,
};

export const EXIGENCES_EMPILEES: Preuve = {
  etude: EXIGENCES_NON_ECRITES,
  chiffre: $localize`:@@preuve.exigences.empilees.chiffre:85,0\u00a0%`,
  sujet: $localize`:@@preuve.exigences.empilees.sujet:d’exigences suivies par GPT-4o quand il en reçoit 19`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.exigences.empilees.barre.1:Une seule exigence`, valeur: '98.7' },
      { nom: $localize`:@@preuve.exigences.empilees.barre.2:19 ensemble, GPT-4o`, valeur: '85.0' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.exigences.empilees:Donnée seule, une exigence est suivie à 98,7\u00a0%. Données ensemble, 19 exigences le sont à 85,0\u00a0% par GPT-4o et à 79,7\u00a0% par Llama 3.3. Après une mise à jour du modèle, 5,9\u00a0% des exigences non écrites reculent de plus de 20\u00a0%\u00a0: presque deux fois plus que les exigences écrites.`,
  limite: $localize`:@@preuve.exigences.empilees.limite:Les demandes ont été fabriquées pour le test, à partir de 60 exigences. Les vôtres peuvent tenir ensemble mieux, ou moins bien.`,
};

export const POURBOIRE_OU_MENACE: Preuve = {
  etude: {
    titre: 'Prompting Science Report 3: I’ll pay you or I’ll kill you -- but will you care?',
    lien: 'https://arxiv.org/abs/2508.00614',
    date: '2025-08-01',
    modeles: $localize`:@@preuve.pourboire.modeles:5 modèles\u00a0: GPT-4o, GPT-4o mini, o4-mini, Gemini 1.5 Flash et Gemini 2.0 Flash`,
  },
  chiffre: $localize`:@@preuve.pourboire.chiffre:−6,1 à +5,3 points`,
  sujet: $localize`:@@preuve.pourboire.sujet:d’écart avec un pourboire ou une menace`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.pourboire.barre.1:Écart de résultat`, valeur: ['-6.1', '5.3'] },
    ],
    unite: $localize`:@@schema.points:points`,
    echelle: { min: -10, max: 10 },
    signe: true,
  },
  mesure: $localize`:@@preuve.pourboire.mesure:Promettre 1\u00a0000 dollars ou menacer de frapper le modèle n’améliore pas le résultat de façon fiable\u00a0: selon le modèle et le test, l’écart va de −6,1 à +5,3 points. Question par question, une variante de la demande peut faire gagner 36 points ou en perdre 35, sans qu’on puisse le prévoir.`,
  limite: $localize`:@@preuve.pourboire.limite:Des questions difficiles, à choix multiples\u00a0: l’étude n’a fait rédiger aucun texte.`,
};

export const ETAPE_PAR_ETAPE: Preuve = {
  etude: {
    titre: 'Prompting Science Report 2: The Decreasing Value of Chain of Thought in Prompting',
    lien: 'https://arxiv.org/abs/2506.07142',
    date: '2025-06-08',
    modeles: $localize`:@@preuve.etapes.modeles:8 modèles, dont 3 qui raisonnent d’eux-mêmes\u00a0: o3-mini, o4-mini et Gemini 2.5 Flash`,
  },
  chiffre: $localize`:@@preuve.etapes.chiffre:20 à 80\u00a0%`,
  sujet: $localize`:@@preuve.etapes.sujet:de temps de réponse en plus`,
  schema: {
    barres: [{ nom: $localize`:@@preuve.etapes.barre.1:Temps en plus`, valeur: ['20', '80'] }],
    unite: '%',
  },
  mesure: $localize`:@@preuve.etapes.mesure:Sur les modèles qui raisonnent d’eux-mêmes, la phrase ajoute 2,9 points à o3-mini et 3,1 à o4-mini, en retire 3,3 à Gemini 2.5 Flash, et allonge le temps de réponse de 20 à 80\u00a0%. Les autres modèles gagnent un peu en moyenne, avec des réponses moins régulières.`,
  limite: $localize`:@@preuve.etapes.limite:198 questions de science très difficiles, à choix multiples. Vos demandes de tous les jours leur ressemblent peu.`,
};
