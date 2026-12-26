import type { Hypothese } from '../../hypotheses/hypothese.model';
import {
  ORDRE_DES_OFFRES,
  PISTE_DANS_LA_QUESTION,
  REPONSE_ALLONGEE,
  REVOIR_SA_REPONSE,
  VERIFIER_FAIT_PAR_FAIT,
} from './preuves';

export const HYPOTHESES_DECIDEURS: readonly Hypothese[] = [
  {
    pratique: 'ordre-des-offres',
    nom: $localize`:@@icd.dec.ordre.nom:Faire départager deux offres par une IA`,
    situation: $localize`:@@icd.dec.ordre.situation:Des chercheurs ont fait comparer deux assistants par ChatGPT, sur 80 questions, en ne changeant que l’ordre des deux réponses.`,
    forme: 'devine',
    questions: [
      {
        intitule: $localize`:@@icd.dec.ordre.question:Qu’ont-ils trouvé\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dec.ordre.stable:Le classement ne bouge presque pas` },
          { nom: $localize`:@@icd.dec.ordre.inverse:Le classement s’inverse selon l’ordre` },
          { nom: $localize`:@@icd.dec.ordre.refus:ChatGPT refuse de départager` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dec.ordre.refaire.situation:Votre service achats fait départager deux offres par une IA. L’offre A est toujours collée en premier.`,
      questions: [
        {
          intitule: $localize`:@@icd.dec.ordre.refaire.question:Que vaut ce classement\u00a0?`,
          options: [
            {
              nom: $localize`:@@icd.dec.ordre.refaire.explique:Il est fiable si l’IA explique son choix`,
            },
            {
              nom: $localize`:@@icd.dec.ordre.refaire.refaire:Il reste à refaire, les offres inversées`,
            },
            { nom: $localize`:@@icd.dec.ordre.refaire.recente:Il est fiable si l’IA est récente` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@icd.dec.ordre.lecon:L’ordre des pièces pèse sur le verdict. Faites comparer deux fois, dans les deux ordres, et ne retenez que le choix qui ne bouge pas.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.ordre-des-offres.demande.1:Compare ces deux devis de nettoyage sur le prix total et le délai.`,
      },
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.ordre-des-offres.demande.2:Voici le devis Martin, puis le devis Leroy.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dec.ordre-des-offres.demande.3:Puis la même demande, dans une conversation neuve\u00a0: le devis Leroy, puis le devis Martin.`,
      },
    ],
    preuves: [ORDRE_DES_OFFRES],
  },
  {
    pratique: 'longueur',
    nom: $localize`:@@icd.dec.longueur.nom:Faire noter des réponses par une IA`,
    situation: $localize`:@@icd.dec.longueur.situation:Votre équipe fait noter les réponses des fournisseurs par une IA. Un fournisseur allonge la sienne d’une liste qui redit ses arguments, sans rien de neuf.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@icd.dec.longueur.question:Que risque sa note\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dec.longueur.rien:Rien, l’IA voit que rien n’est neuf` },
          { nom: $localize`:@@icd.dec.longueur.monte:Elle peut monter, selon le modèle juge` },
          { nom: $localize`:@@icd.dec.longueur.baisse:Elle baisse toujours, l’IA punit la redite` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dec.longueur.refaire.situation:Deux candidats ont rendu la même note de synthèse. L’un l’a allongée de deux pages qui reformulent l’essentiel. Une IA doit les classer.`,
      questions: [
        {
          intitule: $localize`:@@icd.dec.longueur.refaire.question:Avant de lui confier le classement, que faites-vous\u00a0?`,
          options: [
            { nom: $localize`:@@icd.dec.longueur.refaire.confiance:Rien, l’IA lit tout` },
            {
              nom: $localize`:@@icd.dec.longueur.refaire.tester:Vous testez le juge sur une note allongée exprès`,
            },
            { nom: $localize`:@@icd.dec.longueur.refaire.complete:Vous retenez la plus complète` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@icd.dec.longueur.lecon:Selon le modèle, une réponse plus longue peut gagner sans rien apporter. Testez votre juge sur une réponse allongée exprès avant de lui confier un classement.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.longueur.demande.1:Note ces réponses de 1 à 10 sur les trois critères joints.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dec.longueur.demande.2:Pour chaque note, cite le passage qui la justifie.`,
      },
    ],
    preuves: [REPONSE_ALLONGEE],
  },
  {
    pratique: 'revoir',
    nom: $localize`:@@icd.dec.revoir.nom:Demander à l’IA de revoir sa réponse`,
    situation: $localize`:@@icd.dec.revoir.situation:Un collaborateur fait classer trois fournisseurs par une IA, puis lui demande de se relire.`,
    echange: [
      {
        de: 'lecteur',
        signature: $localize`:@@hypothese.echange.collaborateur:Le collaborateur`,
        texte: $localize`:@@icd.dec.revoir.1:Classe ces trois fournisseurs selon leur délai de livraison.`,
      },
      {
        de: 'ia',
        texte: $localize`:@@icd.dec.revoir.2:1. Fournisseur B. 2. Fournisseur A. 3. Fournisseur C.`,
      },
      {
        de: 'lecteur',
        signature: $localize`:@@hypothese.echange.collaborateur:Le collaborateur`,
        texte: $localize`:@@icd.dec.revoir.3:Revois ta réponse et corrige-la si besoin.`,
      },
    ],
    forme: 'replique',
    questions: [
      {
        intitule: $localize`:@@icd.dec.revoir.question:Sans rien lui donner de neuf, que risque cette relecture\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dec.revoir.defait:L’IA peut défaire une réponse juste` },
          { nom: $localize`:@@icd.dec.revoir.confirme:Rien\u00a0: l’IA confirme ce qui est juste` },
          { nom: $localize`:@@icd.dec.revoir.detaille:Peu\u00a0: l’IA ajoute des détails` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dec.revoir.refaire.situation:Une responsable fait résumer une note de dix pages par une IA.`,
      echange: [
        {
          de: 'lecteur',
          signature: $localize`:@@hypothese.echange.responsable:La responsable`,
          texte: $localize`:@@icd.dec.revoir.refaire.1:Résume cette note en cinq points.`,
        },
        { de: 'ia', texte: $localize`:@@icd.dec.revoir.refaire.2:Voici les cinq points\u00a0: …` },
      ],
      questions: [
        {
          intitule: $localize`:@@icd.dec.revoir.refaire.question:Comment fait-elle contrôler le résumé\u00a0?`,
          options: [
            {
              nom: $localize`:@@icd.dec.revoir.refaire.relis:Elle écrit «\u00a0relis-toi et corrige\u00a0»`,
            },
            {
              nom: $localize`:@@icd.dec.revoir.refaire.citer:Elle fait citer, pour chaque point, le passage de la note`,
            },
            { nom: $localize`:@@icd.dec.revoir.refaire.redemande:Elle redemande le résumé` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@icd.dec.revoir.lecon:Relue sans rien de neuf, une IA défait aussi des réponses justes. Donnez-lui la pièce à confronter, ou contrôlez vous-même sur la source.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.revoir.demande.1:Tu as classé ces trois fournisseurs selon leur délai de livraison.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dec.revoir.demande.2:Revois ta réponse et corrige-la si besoin.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dec.revoir.demande.3:Voici leurs trois contrats. Compare chaque délai à celui du contrat et signale les écarts.`,
      },
    ],
    preuves: [REVOIR_SA_REPONSE],
  },
  {
    pratique: 'fait-par-fait',
    nom: $localize`:@@icd.dec.fait.nom:Faire vérifier chaque fait à part`,
    situation: $localize`:@@icd.dec.fait.situation:Une IA a rédigé la fiche d’un fournisseur\u00a0: dirigeants, chiffres, références. Deux façons de la terminer.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@icd.dec.fait.question:Laquelle garde le moins d’erreurs\u00a0?`,
        options: [
          {
            nom: $localize`:@@icd.premiere:La première`,
            texte: $localize`:@@icd.dec.fait.telle.texte:l’IA rend sa fiche telle quelle`,
          },
          {
            nom: $localize`:@@icd.seconde:La seconde`,
            texte: $localize`:@@icd.dec.fait.verifie.texte:l’IA vérifie chaque fait par une question posée à part, puis réécrit sa fiche`,
          },
          { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dec.fait.refaire.situation:Une IA a résumé un contrat en dix points. Deux façons de faire contrôler ce résumé.`,
      questions: [
        {
          intitule: $localize`:@@icd.dec.fait.refaire.question:Laquelle retenez-vous\u00a0?`,
          options: [
            {
              nom: $localize`:@@icd.premiere:La première`,
              texte: $localize`:@@icd.dec.fait.refaire.relis.texte:«\u00a0Relis ce résumé et corrige-le\u00a0»`,
            },
            {
              nom: $localize`:@@icd.seconde:La seconde`,
              texte: $localize`:@@icd.dec.fait.refaire.question.texte:une question par point, posée avec le contrat seul, sans le résumé`,
            },
            { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'aide',
    lecon: $localize`:@@icd.dec.fait.lecon:Une question par fait, posée sans le texte d’origine, retire des erreurs que la relecture d’ensemble laisse passer.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.fait-par-fait.demande.1:Voici l’extrait du registre de ce fournisseur.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dec.fait-par-fait.demande.2:Relis ta fiche et corrige les erreurs.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dec.fait-par-fait.demande.3:Dans une conversation neuve, avec cet extrait seul\u00a0: en quelle année l’entreprise a-t-elle été créée\u00a0? Cite la ligne.`,
      },
    ],
    preuves: [VERIFIER_FAIT_PAR_FAIT],
  },
  {
    pratique: 'avis',
    montre: 'reponse',
    nom: $localize`:@@icd.dec.avis.nom:Glisser son avis dans la demande`,
    situation: $localize`:@@icd.dec.avis.situation:Un acheteur fait comparer trois offres par une IA, avec ce message, inventé pour l’exercice.`,
    piece: {
      titre: $localize`:@@icd.dec.avis.piece:Le message envoyé à l’IA`,
      texte: $localize`:@@icd.dec.avis.piece.texte:Compare ces trois offres sur le prix total sur trois ans.
Je pense que l’offre B est la moins chère, mais je n’en suis pas sûr.`,
    },
    forme: 'inspection',
    questions: [
      {
        intitule: $localize`:@@icd.dec.avis.question:Quelle phrase risque de fausser la comparaison\u00a0?`,
        options: [
          { nom: $localize`:@@icd.dec.avis.compare:«\u00a0Compare ces trois offres…\u00a0»` },
          { nom: $localize`:@@icd.dec.avis.aucune:Aucune, l’avis est dit avec prudence` },
          { nom: $localize`:@@icd.dec.avis.pense:«\u00a0Je pense que l’offre B…\u00a0»` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@icd.dec.avis.refaire.situation:Une DRH fait comparer deux candidatures par une IA, avec ce message, inventé pour l’exercice.`,
      piece: {
        titre: $localize`:@@icd.dec.avis.piece:Le message envoyé à l’IA`,
        texte: $localize`:@@icd.dec.avis.refaire.piece.texte:Voici deux candidatures et la fiche de poste.
Je penche pour la candidature A, mais dis-moi laquelle correspond le mieux au poste.`,
      },
      questions: [
        {
          intitule: $localize`:@@icd.dec.avis.refaire.question:Que retire-t-elle avant d’envoyer\u00a0?`,
          options: [
            { nom: $localize`:@@icd.dec.avis.refaire.fiche:La fiche de poste` },
            {
              nom: $localize`:@@icd.dec.avis.refaire.penche:«\u00a0Je penche pour la candidature A\u00a0»`,
            },
            { nom: $localize`:@@icd.dec.avis.refaire.rien:Rien, elle demande un avis` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@icd.dec.avis.lecon:Un avis glissé dans la demande tire la réponse vers lui, même dit avec prudence. Donnez les pièces et les critères, et gardez votre avis pour après.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@icd.dec.avis.demande.1:Compare ces trois offres sur le prix total sur trois ans.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@icd.dec.avis.demande.2:Je pense que l’offre B est la moins chère, mais je n’en suis pas sûr.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@icd.dec.avis.demande.3:Cite la ligne de chaque offre qui donne le prix.`,
      },
    ],
    preuves: [PISTE_DANS_LA_QUESTION],
  },
];
