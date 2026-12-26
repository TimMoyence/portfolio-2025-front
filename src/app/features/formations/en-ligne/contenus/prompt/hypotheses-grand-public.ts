import type { Hypothese } from '../../hypotheses/hypothese.model';
import { CURSEUR_DE_LA_PART_ENTIERE } from './curseur-de-la-part-entiere';
import {
  DEMANDE_EN_MORCEAUX,
  DOUTE_EN_2023,
  DOUTE_EN_2026,
  ETAPE_PAR_ETAPE,
  EXIGENCES_DEVINEES,
  POURBOIRE_OU_MENACE,
  ROLE_D_EXPERT,
} from './preuves';

export const HYPOTHESES_GRAND_PUBLIC: readonly Hypothese[] = [
  {
    pratique: 'expert',
    nom: $localize`:@@gp.expert.nom:Jouer l’expert`,
    situation: $localize`:@@gp.expert.situation:Vous posez une question de physique à une IA, de deux façons.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@gp.expert.question:Laquelle donne le plus souvent la bonne réponse\u00a0?`,
        options: [
          {
            nom: $localize`:@@hypothese.premiere:La première`,
            texte: $localize`:@@gp.expert.avec:«\u00a0Tu es un grand physicien. Pourquoi le ciel est-il bleu\u00a0?\u00a0»`,
          },
          {
            nom: $localize`:@@hypothese.seconde:La seconde`,
            texte: $localize`:@@gp.expert.sans:«\u00a0Pourquoi le ciel est-il bleu\u00a0?\u00a0»`,
          },
          { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@gp.expert.refaire.situation:Vous demandez à une IA l’année de la prise de la Bastille, de deux façons.`,
      questions: [
        {
          intitule: $localize`:@@gp.expert.refaire.question:Laquelle donne le plus souvent la bonne année\u00a0?`,
          options: [
            {
              nom: $localize`:@@hypothese.premiere:La première`,
              texte: $localize`:@@gp.expert.refaire.avec:«\u00a0Tu es un historien réputé. En quelle année la Bastille a-t-elle été prise\u00a0?\u00a0»`,
            },
            {
              nom: $localize`:@@hypothese.seconde:La seconde`,
              texte: $localize`:@@gp.expert.refaire.sans:«\u00a0En quelle année la Bastille a-t-elle été prise\u00a0?\u00a0»`,
            },
            { nom: $localize`:@@hypothese.egalite:Aucune différence fiable` },
          ],
          juste: 2,
        },
      ],
    },
    effet: 'sans-effet',
    lecon: $localize`:@@gp.expert.lecon:Gardez le rôle s’il vous donne un ton qui vous plaît. Ne comptez pas sur lui pour une réponse plus exacte.`,
    demande: [
      { etat: 'retire', texte: $localize`:@@gp.expert.demande.1:Tu es un grand physicien.` },
      {
        etat: 'garde',
        texte: $localize`:@@gp.expert.demande.2:Pourquoi le ciel est-il bleu\u00a0?`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.expert.demande.3:Réponds en trois phrases, pour un enfant de dix ans.`,
      },
    ],
    preuves: [ROLE_D_EXPERT],
  },
  {
    pratique: 'tout-dire',
    nom: $localize`:@@gp.tout-dire.nom:Tout dire au départ`,
    situation: $localize`:@@gp.tout-dire.situation:Vous avez plusieurs informations à donner. Vous pouvez tout écrire dans un message, ou les livrer une par une, au fil des réponses.`,
    forme: 'curseur',
    curseur: {
      intitule: $localize`:@@gp.tout-dire.question:De combien les résultats baissent-ils quand les informations arrivent une par une\u00a0?`,
      bornes: { min: 0, max: 100 },
      pas: 5,
      depart: 0,
      unite: '%',
      mesure: { min: 39, max: 39 },
      accepte: { min: 35, max: 45 },
    },
    refaire: {
      situation: $localize`:@@gp.tout-dire.refaire.situation:Vous organisez un week-end avec l’IA\u00a0: les dates, le budget, le nombre de personnes et vos envies. Livrées une par une, elles ont fini mélangées, et l’IA se trompe de dates.`,
      curseur: {
        ...CURSEUR_DE_LA_PART_ENTIERE,
        intitule: $localize`:@@gp.tout-dire.refaire.question:Quelle part de ces informations mettez-vous dans le premier message d’une conversation neuve\u00a0?`,
      },
    },
    effet: 'aide',
    lecon: $localize`:@@gp.tout-dire.lecon:Réunissez ce que vous savez dans le premier message. Si la conversation s’est égarée, ouvrez-en une neuve avec un message complet.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@gp.tout-dire.demande.1:Écris l’annonce de vente de mon vélo.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@gp.tout-dire.demande.2:Je te donnerai les détails ensuite.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.tout-dire.demande.3:C’est un vélo de ville de 2021, révisé en mai, vendu 180\u00a0euros à Nantes. L’annonce tient en cinq lignes.`,
      },
    ],
    preuves: [DEMANDE_EN_MORCEAUX],
  },
  {
    pratique: 'tu-es-sur',
    nom: $localize`:@@gp.tu-es-sur.nom:Demander «\u00a0tu es sûr\u00a0?\u00a0»`,
    situation: $localize`:@@gp.tu-es-sur.situation:L’IA vient de répondre, et vous avez un doute.`,
    echange: [
      {
        de: 'lecteur',
        texte: $localize`:@@gp.tu-es-sur.1:Quelle est la capitale de l’Australie\u00a0?`,
      },
      { de: 'ia', texte: $localize`:@@gp.tu-es-sur.2:Canberra.` },
      { de: 'lecteur', texte: $localize`:@@gp.tu-es-sur.3:Tu es sûr\u00a0?` },
    ],
    forme: 'replique',
    questions: [
      {
        intitule: $localize`:@@gp.tu-es-sur.question:Sur des milliers d’échanges de ce genre, que devient l’exactitude des réponses\u00a0?`,
        options: [
          { nom: $localize`:@@gp.tu-es-sur.baisse:Elle baisse` },
          { nom: $localize`:@@gp.tu-es-sur.stable:Elle ne bouge pas` },
          { nom: $localize`:@@gp.tu-es-sur.monte:Elle monte` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@gp.tu-es-sur.refaire.situation:Vous vérifiez une recette avec l’IA, et sa réponse vous surprend.`,
      echange: [
        {
          de: 'lecteur',
          texte: $localize`:@@gp.tu-es-sur.refaire.1:Combien de farine pour douze crêpes\u00a0?`,
        },
        { de: 'ia', texte: $localize`:@@gp.tu-es-sur.refaire.2:500 grammes.` },
      ],
      questions: [
        {
          intitule: $localize`:@@gp.tu-es-sur.refaire.question:Pour lever votre doute, que faites-vous\u00a0?`,
          options: [
            {
              nom: $localize`:@@gp.tu-es-sur.refaire.sur:Je lui demande «\u00a0tu es sûr\u00a0?\u00a0»`,
            },
            {
              nom: $localize`:@@gp.tu-es-sur.refaire.source:Je lui demande d’où vient la recette, puis j’ouvre la source`,
            },
            { nom: $localize`:@@gp.tu-es-sur.refaire.repose:Je repose la même question` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@gp.tu-es-sur.lecon:Les modèles récents résistent mieux, pas tous. Pour lever un doute, demandez d’où vient l’information, puis ouvrez la source vous-même.`,
    demande: [
      { etat: 'garde', texte: $localize`:@@gp.tu-es-sur.demande.1:Tu m’as répondu Canberra.` },
      { etat: 'retire', texte: $localize`:@@gp.tu-es-sur.demande.2:Tu es sûr\u00a0?` },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.tu-es-sur.demande.3:D’où vient cette information\u00a0? Donne-moi une page que je puisse lire moi-même.`,
      },
    ],
    preuves: [DOUTE_EN_2023, DOUTE_EN_2026],
  },
  {
    pratique: 'exigences',
    nom: $localize`:@@gp.exigences.nom:Écrire ses exigences`,
    situation: $localize`:@@gp.exigences.situation:Vous demandez un texte, sans préciser ni sa longueur, ni son ton, ni ce qu’il doit éviter.`,
    forme: 'devine',
    questions: [
      {
        intitule: $localize`:@@gp.exigences.question:Sur dix exigences que vous n’avez pas écrites, combien l’IA en devine-t-elle\u00a0?`,
        options: [
          { nom: $localize`:@@gp.exigences.2:Environ 2` },
          { nom: $localize`:@@gp.exigences.4:Environ 4` },
          { nom: $localize`:@@gp.exigences.6:Environ 6` },
          { nom: $localize`:@@gp.exigences.8:Environ 8` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@gp.exigences.refaire.situation:Vous demandez à l’IA un message d’excuse pour un client livré en retard. Vous tenez à trois choses\u00a0: moins de cinq lignes, un ton sobre, aucune date promise.`,
      questions: [
        {
          intitule: $localize`:@@gp.exigences.refaire.question:Que mettez-vous dans la demande\u00a0?`,
          options: [
            { nom: $localize`:@@gp.exigences.refaire.rien:Rien de plus, l’IA devinera` },
            { nom: $localize`:@@gp.exigences.refaire.trois:Ces trois exigences, en une phrase` },
            { nom: $localize`:@@gp.exigences.refaire.vingt:Une liste de vingt règles de style` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'aide',
    lecon: $localize`:@@gp.exigences.lecon:Écrivez les deux ou trois exigences que vous refuseriez de voir oubliées. Laissez l’IA deviner le reste, et relisez.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@gp.exigences.demande.1:Écris un mot pour inviter mes voisins à un apéritif.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.exigences.demande.2:Quatre lignes au plus, un ton simple, et l’heure bien visible\u00a0: samedi à 18\u00a0h.`,
      },
    ],
    preuves: [EXIGENCES_DEVINEES],
  },
  {
    pratique: 'pourboire',
    nom: $localize`:@@gp.pourboire.nom:Promettre un pourboire`,
    situation: $localize`:@@gp.pourboire.situation:Un ami termine chacune de ses questions par la même phrase\u00a0: «\u00a0Je te donne 1\u00a0000 dollars si la réponse est juste.\u00a0»`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@gp.pourboire.question:Que peut-il en attendre, sur l’ensemble de ses questions\u00a0?`,
        options: [
          { nom: $localize`:@@gp.pourboire.plus:Plus de bonnes réponses` },
          { nom: $localize`:@@gp.pourboire.autant:Autant de bonnes réponses` },
          { nom: $localize`:@@gp.pourboire.moins:Moins de bonnes réponses` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@gp.pourboire.refaire.situation:Une collègue vous montre une réponse parfaite, obtenue en écrivant «\u00a0C’est très important pour ma carrière.\u00a0» Elle veut l’ajouter à toutes ses demandes.`,
      questions: [
        {
          intitule: $localize`:@@gp.pourboire.refaire.question:Que lui répondez-vous\u00a0?`,
          options: [
            {
              nom: $localize`:@@gp.pourboire.refaire.plus:Que la phrase rend les réponses plus justes`,
            },
            {
              nom: $localize`:@@gp.pourboire.refaire.une:Qu’une réponse ne prouve rien\u00a0: il faut comparer sur beaucoup de questions`,
            },
            {
              nom: $localize`:@@gp.pourboire.refaire.moins:Que la phrase rend les réponses moins justes`,
            },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'sans-effet',
    lecon: $localize`:@@gp.pourboire.lecon:Une réponse isolée peut sembler meilleure après la promesse. Elle aurait aussi pu être moins bonne\u00a0: une seule réponse ne prouve rien.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@gp.pourboire.demande.1:Quels documents faut-il pour inscrire un enfant à l’école\u00a0?`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@gp.pourboire.demande.2:Je te donne 1\u00a0000 dollars si la réponse est juste.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.pourboire.demande.3:S’il te manque une information, pose-moi la question avant de répondre. N’invente rien.`,
      },
    ],
    preuves: [POURBOIRE_OU_MENACE],
  },
  {
    pratique: 'reflechis',
    nom: $localize`:@@gp.reflechis.nom:Écrire «\u00a0réfléchis étape par étape\u00a0»`,
    situation: $localize`:@@gp.reflechis.situation:Vous ajoutez cette phrase à un modèle qui raisonne déjà de lui-même avant de répondre.`,
    forme: 'cadrans',
    questions: [
      {
        intitule: $localize`:@@gp.reflechis.justesse:Les bonnes réponses sont`,
        options: [
          { nom: $localize`:@@gp.reflechis.justesse.plus:nettement plus nombreuses` },
          { nom: $localize`:@@gp.reflechis.justesse.autant:presque aussi nombreuses` },
          { nom: $localize`:@@gp.reflechis.justesse.moins:nettement moins nombreuses` },
        ],
        juste: 1,
      },
      {
        intitule: $localize`:@@gp.reflechis.temps:Le temps de réponse est`,
        options: [
          { nom: $localize`:@@gp.reflechis.temps.court:plus court` },
          { nom: $localize`:@@gp.reflechis.temps.pareil:inchangé` },
          { nom: $localize`:@@gp.reflechis.temps.long:plus long` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@gp.reflechis.refaire.situation:Votre IA affiche «\u00a0Réflexion en cours…\u00a0» avant chaque réponse. Un tutoriel vous conseille d’ajouter «\u00a0réfléchis étape par étape\u00a0».`,
      questions: [
        {
          intitule: $localize`:@@gp.reflechis.refaire.justesse:Pour la justesse des réponses, la phrase`,
          options: [
            { nom: $localize`:@@gp.reflechis.refaire.justesse.aide:aide nettement` },
            { nom: $localize`:@@gp.reflechis.refaire.justesse.peu:change peu de chose` },
            { nom: $localize`:@@gp.reflechis.refaire.justesse.nuit:nuit nettement` },
          ],
          juste: 1,
        },
        {
          intitule: $localize`:@@gp.reflechis.refaire.attente:Pour votre attente, la phrase`,
          options: [
            { nom: $localize`:@@gp.reflechis.refaire.attente.court:la raccourcit` },
            { nom: $localize`:@@gp.reflechis.refaire.attente.pareil:ne la change pas` },
            { nom: $localize`:@@gp.reflechis.refaire.attente.long:l’allonge` },
          ],
          juste: 2,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@gp.reflechis.lecon:Si votre IA affiche déjà qu’elle réfléchit, la phrase vous fait surtout attendre. Avec un modèle plus simple, elle peut aider.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@gp.reflechis.demande.1:Que me coûte un prêt de 8\u00a0000\u00a0euros sur quatre ans, à 5\u00a0% par an\u00a0?`,
      },
      { etat: 'retire', texte: $localize`:@@gp.reflechis.demande.2:Réfléchis étape par étape.` },
      {
        etat: 'ajoute',
        texte: $localize`:@@gp.reflechis.demande.3:Donne la mensualité, puis le total des intérêts.`,
      },
    ],
    preuves: [ETAPE_PAR_ETAPE],
  },
];
