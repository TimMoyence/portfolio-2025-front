import type { Pari } from '../../paris/pari.model';
import {
  FICHIER_DE_CONTEXTE,
  PLUSIEURS_APPROCHES,
  QUESTIONS_DE_L_AGENT,
  TESTS_A_PORTEE,
  TESTS_ECRITS_PAR_L_AGENT,
} from './preuves-des-agents';

export const PARIS_DEVELOPPEURS: readonly Pari[] = [
  {
    pratique: 'fini-quand',
    nom: $localize`:@@dev.fini-quand.nom:«\u00a0Fini quand les tests passent\u00a0»`,
    situation: $localize`:@@dev.fini-quand.situation:Vous avez demandé à un agent de code un module de tri réutilisable, branché sur la page des commandes. Il rend ce compte rendu, inventé pour l’exercice.`,
    piece: {
      titre: $localize`:@@dev.fini-quand.piece:Le compte rendu de l’agent`,
      texte: $localize`:@@dev.fini-quand.piece.texte:Module de tri créé\u00a0: src/tri.ts
Page des commandes\u00a0: le tri fonctionne
Tests\u00a0: tous au vert
Tâche terminée.`,
    },
    forme: 'inspection',
    questions: [
      {
        intitule: $localize`:@@dev.fini-quand.question:Que regardez-vous en premier\u00a0?`,
        options: [
          { nom: $localize`:@@dev.fini-quand.rejouer:Si les tests passent aussi sur votre poste` },
          { nom: $localize`:@@dev.fini-quand.appel:Si la page appelle bien src/tri.ts` },
          { nom: $localize`:@@dev.fini-quand.limites:Si les tests couvrent les cas limites` },
        ],
        juste: 1,
      },
    ],
    effet: 'depend',
    lecon: $localize`:@@dev.fini-quand.lecon:Donnez les tests à l’agent\u00a0: sans eux, il s’arrête trop tôt. Ajoutez une fin qu’aucun test ne dit à votre place\u00a0: quelle page appelle quel module.`,
    preuves: [TESTS_A_PORTEE],
  },
  {
    pratique: 'contexte',
    nom: $localize`:@@dev.contexte.nom:Faire écrire son AGENTS.md par l’agent`,
    situation: $localize`:@@dev.contexte.situation:Deux agents identiques reçoivent les mêmes tâches, dans le même dépôt.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@dev.contexte.question:Lequel résout le plus de tâches\u00a0?`,
        options: [
          {
            nom: $localize`:@@dev.contexte.avec:Le premier`,
            texte: $localize`:@@dev.contexte.avec.texte:lit un AGENTS.md qu’une IA a écrit après avoir parcouru le dépôt`,
          },
          {
            nom: $localize`:@@dev.contexte.sans:Le second`,
            texte: $localize`:@@dev.contexte.sans.texte:n’a aucun fichier de contexte`,
          },
          { nom: $localize`:@@pari.egalite:Aucune différence fiable` },
        ],
        juste: 2,
      },
    ],
    effet: 'sans-effet',
    lecon: $localize`:@@dev.contexte.lecon:Écrivez vous-même ce fichier, court, avec ce que le code ne dit pas\u00a0: la commande à lancer, la règle que personne ne devine.`,
    preuves: [FICHIER_DE_CONTEXTE],
  },
  {
    pratique: 'questions',
    nom: $localize`:@@dev.questions.nom:Laisser l’agent poser ses questions`,
    situation: $localize`:@@dev.questions.situation:Votre demande est floue, et l’agent peut vous interroger avant de coder.`,
    echange: [
      { de: 'lecteur', texte: $localize`:@@dev.questions.1:Corrige l’export des factures.` },
      {
        de: 'ia',
        texte: $localize`:@@dev.questions.2:Quel export, CSV ou PDF\u00a0? Et que devrait-il contenir\u00a0?`,
      },
    ],
    forme: 'replique',
    questions: [
      {
        intitule: $localize`:@@dev.questions.question:Sur des demandes floues, que change cet échange\u00a0?`,
        options: [
          { nom: $localize`:@@dev.questions.mieux:L’agent réussit nettement mieux` },
          { nom: $localize`:@@dev.questions.pareil:L’agent réussit autant, plus lentement` },
          { nom: $localize`:@@dev.questions.pire:L’agent s’éparpille et réussit moins` },
        ],
        juste: 0,
      },
    ],
    effet: 'aide',
    lecon: $localize`:@@dev.questions.lecon:Dites à l’agent de vous interroger avant de coder, et nommez ce que vous savez flou. Il ne s’en apercevra pas toujours seul.`,
    preuves: [QUESTIONS_DE_L_AGENT],
  },
  {
    pratique: 'approches',
    nom: $localize`:@@dev.approches.nom:Demander plusieurs approches avant de coder`,
    situation: $localize`:@@dev.approches.situation:Pour une petite tâche, vous ajoutez\u00a0: «\u00a0Développe plusieurs approches, compare-les, puis code la meilleure.\u00a0»`,
    forme: 'cadrans',
    questions: [
      {
        intitule: $localize`:@@dev.approches.reussite:Les tâches réussies par l’agent sont`,
        options: [
          { nom: $localize`:@@dev.approches.reussite.plus:nettement plus nombreuses` },
          { nom: $localize`:@@dev.approches.reussite.autant:à peu près aussi nombreuses` },
          { nom: $localize`:@@dev.approches.reussite.moins:nettement moins nombreuses` },
        ],
        juste: 1,
      },
      {
        intitule: $localize`:@@dev.approches.jetons:Les jetons de raisonnement dépensés sont`,
        options: [
          { nom: $localize`:@@dev.approches.jetons.autant:à peu près aussi nombreux` },
          {
            nom: $localize`:@@dev.approches.jetons.moitie:environ une fois et demie plus nombreux`,
          },
          { nom: $localize`:@@dev.approches.jetons.double:plus de deux fois plus nombreux` },
        ],
        juste: 2,
      },
    ],
    effet: 'dessert',
    lecon: $localize`:@@dev.approches.lecon:Gardez cette consigne pour un choix que vous voulez vraiment trancher. Sur une correction simple, dites plutôt ce qu’il faut changer.`,
    preuves: [PLUSIEURS_APPROCHES],
  },
  {
    pratique: 'tests-ecrits',
    nom: $localize`:@@dev.tests-ecrits.nom:Demander à l’agent d’écrire des tests`,
    situation: $localize`:@@dev.tests-ecrits.situation:Des chercheurs confient 500 bugs à des agents, deux fois\u00a0: une consigne normale, puis une consigne qui pousse à écrire des tests ou qui en dissuade.`,
    forme: 'curseur',
    curseur: {
      intitule: $localize`:@@dev.tests-ecrits.question:Au plus, combien de bugs corrigés séparent les deux consignes\u00a0?`,
      bornes: { min: 0, max: 200 },
      pas: 5,
      depart: 200,
      unite: $localize`:@@dev.tests-ecrits.unite:bugs`,
      mesure: { min: 0, max: 13 },
      accepte: { min: 0, max: 20 },
    },
    effet: 'sans-effet',
    lecon: $localize`:@@dev.tests-ecrits.lecon:N’attendez pas de ces tests que l’agent corrige mieux aujourd’hui. Demandez-les pour les garder, et vérifiez qu’ils échouent sans la correction.`,
    preuves: [TESTS_ECRITS_PAR_L_AGENT],
  },
];
