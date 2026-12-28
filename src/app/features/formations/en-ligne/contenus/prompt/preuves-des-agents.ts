import type { Preuve } from '../../hypotheses/hypothese.model';

export const TESTS_A_PORTEE: Preuve = {
  etude: {
    titre: 'Building to the Test: Coding Agents Deliver What You Check, Not What You Requested',
    lien: 'https://arxiv.org/abs/2606.28430',
    date: '2026-06-26',
    modeles: $localize`:@@preuve.tests-a-portee.modeles:2 agents, avec Claude Opus 4.7 et GPT-5.5`,
  },
  chiffre: $localize`:@@preuve.tests-a-portee.chiffre:7 livraisons sur 12`,
  sujet: $localize`:@@preuve.tests-a-portee.sujet:avec un module absent ou jamais appelé, tests à portée`,
  schema: {
    barres: [
      {
        nom: $localize`:@@preuve.tests-a-portee.barre.1:Avec les tests à portée`,
        valeur: '7',
        sur: 12,
      },
      { nom: $localize`:@@preuve.tests-a-portee.barre.2:Sans ces tests`, valeur: '0', sur: 6 },
    ],
  },
  mesure: $localize`:@@preuve.tests-a-portee.mesure:Avec les tests à portée, 7 livraisons sur 12 contiennent un module demandé absent ou jamais appelé, alors que 221 ou 222 tests sur 222 passent. Sans ces tests, 0 livraison sur 6 a ce défaut, mais le travail reste inachevé\u00a0: 148 à 189 tests passent.`,
  limite: $localize`:@@preuve.tests-a-portee.limite:Une seule tâche, réécrire en Angular un tableau de données React, et 18 exécutions.`,
};

export const FICHIER_DE_CONTEXTE: Preuve = {
  etude: {
    titre: 'Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?',
    lien: 'https://arxiv.org/abs/2602.11988',
    date: '2026-02-12',
    modeles: $localize`:@@preuve.contexte.modeles:4 couples d’agent et de modèle\u00a0: Claude Code avec Sonnet 4.5, Codex avec GPT-5.2 et GPT-5.1 mini, Qwen Code avec Qwen3 30B`,
  },
  chiffre: $localize`:@@preuve.contexte.chiffre:−0,5 ou −2\u00a0%`,
  sujet: $localize`:@@preuve.contexte.sujet:de réussite avec un fichier écrit par une IA`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.contexte.barre.1:Par une IA, un jeu de tâches`, valeur: '-0.5' },
      { nom: $localize`:@@preuve.contexte.barre.2:Par une IA, l’autre jeu`, valeur: '-2' },
      { nom: $localize`:@@preuve.contexte.barre.3:Par les développeurs`, valeur: '2.4' },
    ],
    unite: '%',
    echelle: { min: -5, max: 5 },
    signe: true,
  },
  mesure: $localize`:@@preuve.contexte.mesure:Écrit par une IA, le fichier change la réussite de −0,5 ou −2\u00a0% selon le jeu de tâches, un écart non significatif, et augmente le coût de 20 à 23\u00a0%. Écrit par les développeurs du projet, il donne 2,4\u00a0% de mieux, non significatif non plus.`,
  limite: $localize`:@@preuve.contexte.limite:L’étude compte les tâches résolues par l’agent. Elle ne mesure pas le respect de vos conventions.`,
};

export const QUESTIONS_DE_L_AGENT: Preuve = {
  etude: {
    titre: 'Ambig-SWE: Interactive Agents to Overcome Underspecificity in Software Engineering',
    lien: 'https://arxiv.org/abs/2502.13069',
    date: '2025-02-18',
    modeles: $localize`:@@preuve.questions.modeles:6 modèles, dont Claude Sonnet 4, Llama 3.1 70B et Qwen 3 Coder`,
  },
  chiffre: $localize`:@@preuve.questions.chiffre:74\u00a0%`,
  sujet: $localize`:@@preuve.questions.sujet:de mieux, au plus, quand l’agent peut poser ses questions`,
  schema: {
    barres: [{ nom: $localize`:@@preuve.questions.barre.1:Gain, au mieux`, valeur: '74' }],
    unite: '%',
    signe: true,
  },
  mesure: $localize`:@@preuve.questions.mesure:Sur des demandes volontairement floues, un agent qui peut interroger l’utilisateur obtient de meilleurs résultats\u00a0: jusqu’à 74\u00a0% de mieux que sans échange.`,
  limite: $localize`:@@preuve.questions.limite:74\u00a0% est le meilleur cas, l’utilisateur était simulé, et la plupart des modèles repèrent mal qu’une demande est floue.`,
};

export const PLUSIEURS_APPROCHES: Preuve = {
  etude: {
    titre:
      'Prompt-Induced Waste in Coding Agents: Reasoning, Effort, Harness Design, and End-to-End Cost',
    lien: 'https://arxiv.org/abs/2608.01347',
    date: '2026-08-02',
    modeles: $localize`:@@preuve.approches.modeles:6 modèles ouverts`,
  },
  chiffre: $localize`:@@preuve.approches.chiffre:2,4 à 7,4 fois plus`,
  sujet: $localize`:@@preuve.approches.sujet:de jetons de raisonnement, sans gain établi`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.approches.barre.1:Réussite avec la consigne`, valeur: '95.2' },
      { nom: $localize`:@@preuve.approches.barre.2:Réussite sans`, valeur: '96.5' },
    ],
    unite: '%',
  },
  mesure: $localize`:@@preuve.approches.mesure:Demander plusieurs approches fait dépenser à l’agent 2,4 à 7,4 fois plus de jetons de raisonnement selon le modèle. La réussite est de 95,2\u00a0% avec la consigne et de 96,5\u00a0% sans\u00a0: aucun gain établi.`,
  limite: $localize`:@@preuve.approches.limite:Des tâches courtes, presque toujours réussies. Un choix d’architecture n’a pas été testé.`,
};

export const TESTS_ECRITS_PAR_L_AGENT: Preuve = {
  etude: {
    titre:
      'Rethinking the Value of Agent-Generated Tests for LLM-Based Software Engineering Agents',
    lien: 'https://arxiv.org/abs/2602.07900',
    date: '2026-02-08',
    modeles: $localize`:@@preuve.tests-ecrits.modeles:4 modèles, sur les 500 tâches de SWE-bench Verified`,
  },
  chiffre: $localize`:@@preuve.tests-ecrits.chiffre:0 à 13 tâches`,
  sujet: $localize`:@@preuve.tests-ecrits.sujet:d’écart sur 500, avec ou sans tests écrits par l’agent`,
  schema: {
    barres: [
      { nom: $localize`:@@preuve.tests-ecrits.barre.1:Écart, sur 500 tâches`, valeur: ['0', '13'] },
    ],
    unite: $localize`:@@schema.taches:tâches`,
    echelle: { min: 0, max: 500 },
  },
  mesure: $localize`:@@preuve.tests-ecrits.mesure:Pousser l’agent à écrire des tests, ou l’en dissuader, déplace le total de 0 à 13 tâches résolues sur 500 selon le modèle\u00a0: un écart non significatif.`,
  limite: $localize`:@@preuve.tests-ecrits.limite:Selon le modèle, l’agent n’a suivi la consigne que sur 36,8 à 93,2\u00a0% des tâches. L’étude compte les bugs corrigés sur le moment. Un test sert aussi à ceux qui modifieront le code plus tard\u00a0: elle ne le mesure pas.`,
};
