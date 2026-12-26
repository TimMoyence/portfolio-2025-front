import type { Hypothese } from '../../hypotheses/hypothese.model';
import { CURSEUR_DE_LA_PART_ENTIERE } from './curseur-de-la-part-entiere';
import {
  FICHIER_DE_CONTEXTE,
  PLUSIEURS_APPROCHES,
  QUESTIONS_DE_L_AGENT,
  TESTS_A_PORTEE,
  TESTS_ECRITS_PAR_L_AGENT,
} from './preuves-des-agents';

export const HYPOTHESES_DEVELOPPEURS: readonly Hypothese[] = [
  {
    pratique: 'fini-quand',
    montre: 'pratique',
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
    refaire: {
      situation: $localize`:@@dev.fini-quand.refaire.situation:Vous avez demandé à un agent de code un export CSV des factures, lancé depuis la page Factures. Il rend ce compte rendu, inventé pour l’exercice.`,
      piece: {
        titre: $localize`:@@dev.fini-quand.refaire.piece:Le compte rendu de l’agent`,
        texte: $localize`:@@dev.fini-quand.refaire.piece.texte:Export créé\u00a0: src/export/factures.ts
Bouton «\u00a0Exporter\u00a0» ajouté à la page Factures
Tests\u00a0: 14 au vert
Tâche terminée.`,
      },
      questions: [
        {
          intitule: $localize`:@@dev.fini-quand.refaire.question:Que vérifiez-vous en premier\u00a0?`,
          options: [
            {
              nom: $localize`:@@dev.fini-quand.refaire.rejouer:Si les 14 tests passent sur votre poste`,
            },
            {
              nom: $localize`:@@dev.fini-quand.refaire.appel:Si le bouton appelle bien src/export/factures.ts`,
            },
            { nom: $localize`:@@dev.fini-quand.refaire.tableur:Si le CSV s’ouvre dans un tableur` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@dev.fini-quand.lecon:Donnez les tests à l’agent\u00a0: sans eux, il s’arrête trop tôt. Ajoutez une fin qu’aucun test ne dit à votre place\u00a0: quelle page appelle quel module.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dev.fini-quand.demande.1:Crée un module de tri réutilisable dans src/tri.ts.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dev.fini-quand.demande.2:C’est fini quand les tests passent.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dev.fini-quand.demande.3:C’est fini quand la page des commandes appelle ce module et que les tests passent. Montre-moi la ligne de l’appel.`,
      },
    ],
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
          { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@dev.contexte.refaire.situation:Pour un nouveau dépôt, vous hésitez entre deux fichiers de contexte à donner à l’agent.`,
      questions: [
        {
          intitule: $localize`:@@dev.contexte.refaire.question:Lequel gardez-vous\u00a0?`,
          options: [
            {
              nom: $localize`:@@dev.contexte.avec:Le premier`,
              texte: $localize`:@@dev.contexte.refaire.genere.texte:trois pages générées par une IA, qui résument l’architecture`,
            },
            {
              nom: $localize`:@@dev.contexte.sans:Le second`,
              texte: $localize`:@@dev.contexte.refaire.ecrit.texte:dix lignes écrites par vous\u00a0: la commande des tests, la règle de nommage que le code ne montre pas`,
            },
            { nom: $localize`:@@dev.contexte.refaire.aucun:Aucun, l’agent lit le code` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'sans-effet',
    lecon: $localize`:@@dev.contexte.lecon:Écrivez vous-même ce fichier, court, avec ce que le code ne dit pas\u00a0: la commande à lancer, la règle que personne ne devine.`,
    demande: [
      { etat: 'garde', texte: $localize`:@@dev.contexte.demande.1:Crée un fichier AGENTS.md.` },
      {
        etat: 'retire',
        texte: $localize`:@@dev.contexte.demande.2:Parcours le dépôt et résume son architecture.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dev.contexte.demande.3:N’y mets que ces deux lignes\u00a0: «\u00a0Lancer npm run test:unit\u00a0» et «\u00a0Un montant se stocke en centimes\u00a0».`,
      },
    ],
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
    refaire: {
      situation: $localize`:@@dev.questions.refaire.situation:Vous confiez une demande floue à un agent, qui se lance aussitôt.`,
      echange: [
        { de: 'lecteur', texte: $localize`:@@dev.questions.refaire.1:Accélère la page d’accueil.` },
        {
          de: 'ia',
          texte: $localize`:@@dev.questions.refaire.2:Je commence par compresser les images.`,
        },
      ],
      questions: [
        {
          intitule: $localize`:@@dev.questions.refaire.question:Qu’auriez-vous dû écrire en plus\u00a0?`,
          options: [
            {
              nom: $localize`:@@dev.questions.refaire.rien:Rien, l’agent trouvera ce qui est lent`,
            },
            {
              nom: $localize`:@@dev.questions.refaire.interroger:«\u00a0Pose-moi tes questions avant de coder\u00a0: je ne sais pas encore ce qui est lent.\u00a0»`,
            },
            { nom: $localize`:@@dev.questions.refaire.vite:«\u00a0Fais au plus vite.\u00a0»` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'aide',
    lecon: $localize`:@@dev.questions.lecon:Dites à l’agent de vous interroger avant de coder, et nommez ce que vous savez flou. Il ne s’en apercevra pas toujours seul.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dev.questions.demande.1:Corrige l’export des factures.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dev.questions.demande.2:Le format attendu n’est pas tranché\u00a0: interroge-moi là-dessus avant de coder.`,
      },
    ],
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
    refaire: {
      situation: $localize`:@@dev.approches.refaire.situation:Deux tâches attendent l’agent\u00a0: corriger une faute de frappe dans un message d’erreur, et choisir la bibliothèque de paiement du projet.`,
      questions: [
        {
          intitule: $localize`:@@dev.approches.refaire.faute:Pour la faute de frappe, vous demandez`,
          options: [
            {
              nom: $localize`:@@dev.approches.refaire.faute.plusieurs:plusieurs approches comparées`,
            },
            {
              nom: $localize`:@@dev.approches.refaire.faute.dire:la correction, en disant quoi changer`,
            },
            { nom: $localize`:@@dev.approches.refaire.faute.refonte:une refonte du module` },
          ],
          juste: 1,
        },
        {
          intitule: $localize`:@@dev.approches.refaire.paiement:Pour la bibliothèque de paiement, vous demandez`,
          options: [
            { nom: $localize`:@@dev.approches.refaire.paiement.premiere:la première qui marche` },
            {
              nom: $localize`:@@dev.approches.refaire.paiement.plusieurs:plusieurs approches comparées`,
            },
            { nom: $localize`:@@dev.approches.refaire.paiement.aucune:de ne pas en prendre` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@dev.approches.lecon:Gardez cette consigne pour un choix que vous voulez vraiment trancher. Sur une correction simple, dites plutôt ce qu’il faut changer.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dev.approches.demande.1:Le bouton «\u00a0Payer\u00a0» reste actif pendant l’envoi.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dev.approches.demande.2:Développe plusieurs approches, compare-les, puis code la meilleure.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dev.approches.demande.3:Désactive-le du clic à la réponse du serveur.`,
      },
    ],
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
    refaire: {
      situation: $localize`:@@dev.tests-ecrits.refaire.situation:Un agent corrige un bug et livre trois tests neufs qui visent ce bug. Vous voulez savoir s’ils protègent vraiment la correction.`,
      curseur: {
        ...CURSEUR_DE_LA_PART_ENTIERE,
        intitule: $localize`:@@dev.tests-ecrits.refaire.question:Quelle part de ces tests doit échouer quand vous retirez la correction\u00a0?`,
      },
    },
    effet: 'sans-effet',
    lecon: $localize`:@@dev.tests-ecrits.lecon:N’attendez pas de ces tests que l’agent corrige mieux aujourd’hui. Demandez-les pour les garder, et vérifiez qu’ils échouent sans la correction.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dev.tests-ecrits.demande.1:Corrige le calcul de la remise\u00a0: 10\u00a0% sur 50\u00a0euros doivent donner 5\u00a0euros.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dev.tests-ecrits.demande.2:Écris beaucoup de tests, pour mieux corriger.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dev.tests-ecrits.demande.3:Ajoute un test, puis montre-moi qu’il échoue sans ta correction.`,
      },
    ],
    preuves: [TESTS_ECRITS_PAR_L_AGENT],
  },
];
