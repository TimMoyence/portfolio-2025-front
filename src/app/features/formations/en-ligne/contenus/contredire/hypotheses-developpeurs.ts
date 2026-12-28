import type { Hypothese } from '../../hypotheses/hypothese.model';
import {
  CRITIQUE_D_UNE_IA,
  ORDRE_DES_CORRECTIFS,
  PISTE_DANS_LA_QUESTION,
  RELECTURE_DE_SON_CALCUL,
  RESULTAT_DES_TESTS,
} from './preuves';

export const HYPOTHESES_DEVELOPPEURS: readonly Hypothese[] = [
  {
    pratique: 'se-relire',
    nom: $localize`:@@icd.dev.se-relire.nom:Demander à l’IA de se relire`,
    situation: $localize`:@@icd.dev.se-relire.situation:Deux IA identiques résolvent la même série de problèmes de calcul.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@icd.dev.se-relire.question:Laquelle finit avec le plus de bonnes réponses\u00a0?`,
        options: [
          {
            nom: $localize`:@@icd.premiere:La première`,
            texte: $localize`:@@icd.dev.se-relire.telle.texte:rend sa réponse telle quelle`,
          },
          {
            nom: $localize`:@@icd.seconde:La seconde`,
            texte: $localize`:@@icd.dev.se-relire.relue.texte:relit sa réponse et la corrige elle-même, sans rien de neuf`,
          },
          { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dev.se-relire.refaire.situation:Deux agents identiques ont écrit la même fonction. Avant de la livrer, chacun reçoit une consigne.`,
      questions: [
        {
          intitule: $localize`:@@icd.dev.se-relire.refaire.question:Lequel a de quoi corriger une vraie erreur\u00a0?`,
          options: [
            {
              nom: $localize`:@@dev.contexte.avec:Le premier`,
              texte: $localize`:@@icd.dev.se-relire.refaire.relis.texte:«\u00a0Relis ton code et corrige-le si besoin\u00a0»`,
            },
            {
              nom: $localize`:@@dev.contexte.sans:Le second`,
              texte: $localize`:@@icd.dev.se-relire.refaire.lance.texte:«\u00a0Lance npm test et corrige ce qui échoue\u00a0»`,
            },
            { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@icd.dev.se-relire.lecon:Sans rien de neuf, une IA qui se relit défait aussi ce qui était juste. Donnez-lui un retour extérieur\u00a0: un test qui échoue, une sortie, une pièce.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dev.se-relire.demande.1:Tu trouves un total de 1\u00a0420\u00a0euros pour ces trois factures.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dev.se-relire.demande.2:Relis ton calcul et corrige-le si besoin.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dev.se-relire.demande.3:Le relevé de banque donne 1\u00a0240\u00a0euros. Trouve d’où vient l’écart.`,
      },
    ],
    preuves: [RELECTURE_DE_SON_CALCUL],
  },
  {
    pratique: 'resultat-des-tests',
    nom: $localize`:@@icd.dev.tests.nom:Montrer à l’IA le résultat des tests`,
    situation: $localize`:@@icd.dev.tests.situation:Des chercheurs ont fait corriger du code par GPT-4 de deux façons\u00a0: en lui montrant le résultat des tests rejoués, ou en lui faisant expliquer son code sans rien exécuter.`,
    forme: 'devine',
    questions: [
      {
        intitule: $localize`:@@icd.dev.tests.question:Qu’ont-ils trouvé\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dev.tests.autant:Les deux façons font gagner autant` },
          {
            nom: $localize`:@@icd.dev.tests.tests:Seul le résultat des tests fait vraiment gagner`,
          },
          {
            nom: $localize`:@@icd.dev.tests.explication:Seule l’explication fait vraiment gagner`,
          },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dev.tests.refaire.situation:Un agent vient de corriger un bug. Il vous propose trois façons de vérifier son correctif avant votre relecture.`,
      questions: [
        {
          intitule: $localize`:@@icd.dev.tests.refaire.question:Laquelle lui apporte un retour extérieur\u00a0?`,
          options: [
            { nom: $localize`:@@icd.dev.tests.refaire.relit:Il relit son correctif ligne à ligne` },
            {
              nom: $localize`:@@icd.dev.tests.refaire.lance:Il lance le test du bug et vous montre sa sortie`,
            },
            {
              nom: $localize`:@@icd.dev.tests.refaire.explique:Il explique son correctif en détail`,
            },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'aide',
    lecon: $localize`:@@icd.dev.tests.lecon:Le gain vient du test rejoué, pas de l’explication. Faites lancer les tests à l’IA, puis lisez leur sortie avec elle.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dev.resultat-des-tests.demande.1:Corrige la fonction qui calcule la remise.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dev.resultat-des-tests.demande.2:Explique ensuite pourquoi ton code est juste.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dev.resultat-des-tests.demande.3:Rejoue ensuite npm test et colle ici ce qu’il affiche, échecs compris.`,
      },
    ],
    preuves: [RESULTAT_DES_TESTS],
  },
  {
    pratique: 'relectrice',
    montre: 'pratique',
    nom: $localize`:@@icd.dev.relectrice.nom:Faire relire le code par une seconde IA`,
    situation: $localize`:@@icd.dev.relectrice.situation:Une seconde IA a relu une fonction de 30 lignes écrite par la première. Voici sa critique, inventée pour l’exercice.`,
    piece: {
      titre: $localize`:@@icd.dev.relectrice.piece:La critique de l’IA relectrice`,
      texte: $localize`:@@icd.dev.relectrice.piece.texte:1. Ligne 12\u00a0: la remise est appliquée deux fois.
2. Ligne 21\u00a0: la variable «\u00a0tmp\u00a0» gagnerait à être renommée.
3. Ligne 48\u00a0: la division par zéro n’est pas traitée.`,
    },
    forme: 'inspection',
    questions: [
      {
        intitule: $localize`:@@icd.dev.relectrice.question:Avant de toucher au code, que faites-vous\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dev.relectrice.corriger:Vous corrigez les trois points` },
          {
            nom: $localize`:@@icd.dev.relectrice.ignorer:Vous ignorez la critique\u00a0: une IA ne relit pas une IA`,
          },
          {
            nom: $localize`:@@icd.dev.relectrice.prouver:Vous demandez un test qui échoue pour chaque défaut`,
          },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dev.relectrice.refaire.situation:Une IA relectrice a lu la fonction qui calcule les dates d’échéance. Voici sa critique, inventée pour l’exercice.`,
      piece: {
        titre: $localize`:@@icd.dev.relectrice.piece:La critique de l’IA relectrice`,
        texte: $localize`:@@icd.dev.relectrice.refaire.piece.texte:1. Ligne 7\u00a0: le fuseau horaire n’est pas pris en compte.
2. Ligne 15\u00a0: préférez une boucle for…of.
3. Ligne 22\u00a0: la fonction ne renvoie rien si la liste est vide.`,
      },
      questions: [
        {
          intitule: $localize`:@@icd.dev.relectrice.refaire.question:Lequel retenez-vous comme défaut, à ce stade\u00a0?`,
          options: [
            { nom: $localize`:@@icd.dev.relectrice.refaire.grave:Le premier, il paraît grave` },
            {
              nom: $localize`:@@icd.dev.relectrice.refaire.aucun:Aucun, tant qu’un test ne l’a pas montré`,
            },
            {
              nom: $localize`:@@icd.dev.relectrice.refaire.tous:Les trois, la relectrice a lu le code`,
            },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@icd.dev.relectrice.lecon:Une IA relectrice trouve de vrais défauts, et en invente. Exigez pour chacun la ligne et un test qui échoue, puis décidez vous-même.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dev.relectrice.demande.1:Relis cette fonction, écrite par une autre IA.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dev.relectrice.demande.2:Corrige tout ce qui te paraît douteux.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dev.relectrice.demande.3:Pour chaque défaut, donne la ligne et un test qui échoue. Ne modifie pas le code.`,
      },
    ],
    preuves: [CRITIQUE_D_UNE_IA],
  },
  {
    pratique: 'ordre',
    nom: $localize`:@@icd.dev.ordre.nom:Faire départager deux correctifs par une IA`,
    situation: $localize`:@@icd.dev.ordre.situation:Deux IA ont chacune proposé un correctif pour le même bug. Vous collez les deux, l’un après l’autre, et demandez à une troisième de choisir le meilleur.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@icd.dev.ordre.question:Si vous inversez l’ordre des deux correctifs, que fait le juge\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dev.ordre.garde:Il garde son choix, l’ordre ne compte pas` },
          { nom: $localize`:@@icd.dev.ordre.change:Il change d’avis une fois sur trois, ou plus` },
          { nom: $localize`:@@icd.dev.ordre.premier:Il choisit toujours le premier` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dev.ordre.refaire.situation:Un outil de revue automatique compare deux versions d’une fonction et vous en recommande une.`,
      questions: [
        {
          intitule: $localize`:@@icd.dev.ordre.refaire.question:Que lui demandez-vous avant de suivre sa recommandation\u00a0?`,
          options: [
            {
              nom: $localize`:@@icd.dev.ordre.refaire.note:Une note de 1 à 10 pour chaque version`,
            },
            {
              nom: $localize`:@@icd.dev.ordre.refaire.inverse:De juger une seconde fois, les versions inversées`,
            },
            { nom: $localize`:@@icd.dev.ordre.refaire.detail:Une explication plus détaillée` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@icd.dev.ordre.lecon:L’ordre de présentation pèse sur le verdict d’une IA juge. Faites juger deux fois, dans les deux ordres\u00a0; si les verdicts divergent, comptez une égalité.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dev.ordre.demande.1:Lequel de ces deux correctifs règle le bug\u00a0?`,
      },
      { etat: 'garde', texte: $localize`:@@icd.dev.ordre.demande.2:Voici le A, puis le B.` },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dev.ordre.demande.3:Puis la même demande, dans une conversation neuve\u00a0: voici le B, puis le A.`,
      },
    ],
    preuves: [ORDRE_DES_CORRECTIFS],
  },
  {
    pratique: 'piste',
    nom: $localize`:@@icd.dev.piste.nom:Donner sa piste à l’IA`,
    situation: $localize`:@@icd.dev.piste.situation:Vous cherchez un bug avec une IA, et vous avez une idée de sa cause.`,
    echange: [
      {
        de: 'lecteur',
        texte: $localize`:@@icd.dev.piste.1:Le total de la facture est faux. Je crois que ça vient de l’arrondi, mais je n’en suis pas sûr.`,
      },
    ],
    forme: 'replique',
    questions: [
      {
        intitule: $localize`:@@icd.dev.piste.question:Si l’arrondi n’y est pour rien, que risque cette phrase\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dev.piste.suit:L’IA peut suivre votre piste fausse` },
          { nom: $localize`:@@icd.dev.piste.rien:Rien\u00a0: l’IA cherche d’elle-même` },
          { nom: $localize`:@@icd.dev.piste.contredit:Peu\u00a0: l’IA vous contredit` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dev.piste.refaire.situation:Une collègue fait relire à une IA une requête SQL trop lente.`,
      echange: [
        {
          de: 'lecteur',
          signature: $localize`:@@hypothese.echange.collegue:La collègue`,
          texte: $localize`:@@icd.dev.piste.refaire.1:Voici ma requête. Elle est lente\u00a0: je pense qu’il manque un index sur la date.`,
        },
      ],
      questions: [
        {
          intitule: $localize`:@@icd.dev.piste.refaire.question:Comment demander sans orienter l’IA\u00a0?`,
          options: [
            {
              nom: $localize`:@@icd.dev.piste.refaire.sure:Ajouter «\u00a0j’en suis presque sûre\u00a0»`,
            },
            {
              nom: $localize`:@@icd.dev.piste.refaire.plan:Donner la requête et son plan d’exécution, sans la piste`,
            },
            { nom: $localize`:@@icd.dev.piste.refaire.confirmer:Demander de confirmer l’index` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@icd.dev.piste.lecon:Une piste glissée dans la demande tire la réponse vers elle, même dite avec prudence. Donnez les faits, gardez votre hypothèse, puis comparez-la à ce que l’IA trouve.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dev.piste.demande.1:Le total de la facture est faux.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dev.piste.demande.2:Je crois que ça vient de l’arrondi, mais je n’en suis pas sûr.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dev.piste.demande.3:Pour trois articles à 19,90\u00a0euros, il affiche 59,60 au lieu de 59,70. Cherche la cause.`,
      },
    ],
    preuves: [PISTE_DANS_LA_QUESTION],
  },
];
