import type { Hypothese } from '../../hypotheses/hypothese.model';

export const HYPOTHESES_PROUVER: readonly Hypothese[] = [
  {
    pratique: 'exemple-attendu',
    montre: 'reponse',
    nom: $localize`:@@prv.exemple.nom:Décrire le bug`,
    situation: $localize`:@@prv.exemple.situation:Un calendrier décale certaines réservations du soir. Vous demandez la correction à une IA, de deux façons.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@prv.exemple.question:Laquelle lui laisse le moins à deviner\u00a0?`,
        options: [
          {
            nom: $localize`:@@hypothese.premiere:La première`,
            texte: $localize`:@@prv.exemple.precise:«\u00a0Une réservation du 3 mai à 23\u00a0h\u00a030 s’affiche le 4 mai. Elle doit s’afficher le 3 mai.\u00a0»`,
          },
          {
            nom: $localize`:@@hypothese.seconde:La seconde`,
            texte: $localize`:@@prv.exemple.vague:«\u00a0Les réservations du soir sont décalées. Trouve la cause et corrige proprement tout le calendrier.\u00a0»`,
          },
          { nom: $localize`:@@prv.exemple.autant:Autant l’une que l’autre` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@prv.exemple.refaire.situation:Un convertisseur arrondit mal certains prix. Vous écrivez à l’IA.`,
      questions: [
        {
          intitule: $localize`:@@prv.exemple.refaire.question:Que lui donnez-vous\u00a0?`,
          options: [
            {
              nom: $localize`:@@prv.exemple.refaire.verifie:«\u00a0Les arrondis sont faux, vérifie-les tous.\u00a0»`,
            },
            {
              nom: $localize`:@@prv.exemple.refaire.fichier:Le nom du fichier et «\u00a0arrondis mieux\u00a0»`,
            },
            {
              nom: $localize`:@@prv.exemple.refaire.precis:«\u00a012,346 donne 12,34. J’attends 12,35.\u00a0»`,
            },
          ],
          juste: 2,
        },
      ],
    },
    lecon: $localize`:@@prv.exemple.lecon:Donnez une entrée précise, ce que le programme rend aujourd’hui et ce qu’il doit rendre.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@prv.exemple.demande.1:Corrige la date affichée par le calendrier.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@prv.exemple.demande.2:Elle est parfois fausse le soir.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@prv.exemple.demande.3:Une réservation du 3 mai à 23\u00a0h\u00a030 s’affiche le 4 mai\u00a0: elle doit s’afficher le 3 mai.`,
      },
    ],
    preuves: [],
  },
  {
    pratique: 'rouge-d-abord',
    montre: 'reponse',
    nom: $localize`:@@prv.rouge.nom:Un test qui passe`,
    situation: $localize`:@@prv.rouge.situation:Une IA corrige un calcul de TVA et vous montre un test neuf, qui passe.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@prv.rouge.question:Quand ce test montre-t-il que le bug est corrigé\u00a0?`,
        options: [
          { nom: $localize`:@@prv.rouge.passe:Dès maintenant, puisqu’il passe` },
          { nom: $localize`:@@prv.rouge.deux-fois:S’il passe deux fois de suite` },
          { nom: $localize`:@@prv.rouge.avant:S’il a échoué sur ce bug avant la correction` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@prv.rouge.refaire.situation:Votre agent a corrigé le tri d’une liste, puis ajouté un test, qui passe. Vous doutez de ce test.`,
      questions: [
        {
          intitule: $localize`:@@prv.rouge.refaire.question:Que lui demandez-vous\u00a0?`,
          options: [
            { nom: $localize`:@@prv.rouge.refaire.trois:D’ajouter trois autres tests` },
            {
              nom: $localize`:@@prv.rouge.refaire.ancien:De remettre l’ancien code et de relancer ce test`,
            },
            { nom: $localize`:@@prv.rouge.refaire.relire:De relire sa correction` },
          ],
          juste: 1,
        },
      ],
    },
    lecon: $localize`:@@prv.rouge.lecon:Faites écrire et lancer le test avant la correction. S’il échoue pour une autre raison que le bug, il regarde à côté.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@prv.rouge.demande.1:Le total TTC de 100\u00a0euros à 20\u00a0% affiche 102\u00a0euros au lieu de 120\u00a0euros.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@prv.rouge.demande.2:Corrige le calcul et ajoute un test.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@prv.rouge.demande.3:Écris d’abord un test avec ces montants, lance-le et montre-moi qu’il échoue sur 102. Corrige ensuite le calcul, sans toucher au test.`,
      },
    ],
    preuves: [],
  },
  {
    pratique: 'sortie-montree',
    montre: 'pratique',
    nom: $localize`:@@prv.sortie.nom:Lire le compte rendu`,
    situation: $localize`:@@prv.sortie.situation:Une IA a fini de corriger un bug. Voici la fin de son compte rendu, inventée pour l’exercice.`,
    piece: {
      titre: $localize`:@@prv.sortie.piece:Le compte rendu`,
      texte: $localize`:@@prv.sortie.piece.texte:Le bug est corrigé. J’ai ajouté un test.
Tous les tests devraient passer.`,
    },
    forme: 'inspection',
    questions: [
      {
        intitule: $localize`:@@prv.sortie.question:Que lui demandez-vous\u00a0?`,
        options: [
          { nom: $localize`:@@prv.sortie.confirmer:De confirmer que les tests passent` },
          { nom: $localize`:@@prv.sortie.commande:La commande lancée et sa sortie` },
          { nom: $localize`:@@prv.sortie.expliquer:D’expliquer sa correction en détail` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@prv.sortie.refaire.situation:Un agent termine par «\u00a042 tests réussis\u00a0», sans rien montrer d’autre.`,
      questions: [
        {
          intitule: $localize`:@@prv.sortie.refaire.question:Qu’est-ce qui vous permet de le croire\u00a0?`,
          options: [
            {
              nom: $localize`:@@prv.sortie.refaire.relancer:Vous relancez les tests et lisez le même résultat`,
            },
            { nom: $localize`:@@prv.sortie.refaire.nombre:Il donne un nombre précis` },
            { nom: $localize`:@@prv.sortie.refaire.sur:Il vous répond qu’il en est sûr` },
          ],
          juste: 0,
        },
      ],
    },
    lecon: $localize`:@@prv.sortie.lecon:«\u00a0Devrait passer\u00a0» annonce, sans montrer. Demandez ce que l’écran a affiché\u00a0: vous pourrez le comparer chez vous.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@prv.sortie.demande.1:Corrige ce bug et lance tous les tests.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@prv.sortie.demande.2:Dis-moi quand c’est bon.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@prv.sortie.demande.3:Termine par la commande exacte et ce qu’elle affiche, avant et après la correction. Si tu n’as pas pu la lancer, écris-le.`,
      },
    ],
    preuves: [],
  },
];
