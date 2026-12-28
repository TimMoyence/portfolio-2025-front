import type { Hypothese } from '../../hypotheses/hypothese.model';
import {
  DEMANDE_EN_MORCEAUX,
  DOUTE_EN_2023,
  DOUTE_EN_2026,
  ETAPE_PAR_ETAPE,
  EXIGENCES_EMPILEES,
  POURBOIRE_OU_MENACE,
  ROLE_D_EXPERT,
} from './preuves';

export const HYPOTHESES_DECIDEURS: readonly Hypothese[] = [
  {
    pratique: 'exigences',
    nom: $localize`:@@dec.exigences.nom:Tout mettre dans un modèle de demande commun`,
    situation: $localize`:@@dec.exigences.situation:Votre équipe partage un modèle de demande. Chacun y a ajouté sa consigne\u00a0: il en compte 19. Le fournisseur annonce une nouvelle version de son IA.`,
    forme: 'cadrans',
    questions: [
      {
        intitule: $localize`:@@dec.exigences.ensemble:Les 19 consignes, données ensemble, sont suivies`,
        options: [
          { nom: $localize`:@@dec.exigences.ensemble.autant:aussi bien que données une par une` },
          { nom: $localize`:@@dec.exigences.ensemble.moins:moins bien que données une par une` },
          { nom: $localize`:@@dec.exigences.ensemble.mieux:mieux que données une par une` },
        ],
        juste: 1,
      },
      {
        intitule: $localize`:@@dec.exigences.version:Au changement de version, ce qui recule le plus souvent, ce sont`,
        options: [
          { nom: $localize`:@@dec.exigences.version.tues:les exigences que personne n’a écrites` },
          { nom: $localize`:@@dec.exigences.version.ecrites:les consignes écrites` },
          { nom: $localize`:@@dec.exigences.version.pareil:les unes autant que les autres` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@dec.exigences.refaire.situation:Votre service client répond aux réclamations avec un modèle de demande de 25 consignes. Le fournisseur change de version la semaine prochaine.`,
      questions: [
        {
          intitule: $localize`:@@dec.exigences.refaire.avant:Avant le changement, vous`,
          options: [
            {
              nom: $localize`:@@dec.exigences.refaire.avant.ajouter:ajoutez quelques consignes, par sécurité`,
            },
            {
              nom: $localize`:@@dec.exigences.refaire.avant.garder:gardez celles dont l’oubli coûterait cher`,
            },
            { nom: $localize`:@@dec.exigences.refaire.avant.laisser:laissez les 25 en l’état` },
          ],
          juste: 1,
        },
        {
          intitule: $localize`:@@dec.exigences.refaire.apres:Après le changement, vous`,
          options: [
            {
              nom: $localize`:@@dec.exigences.refaire.apres.rejouer:rejouez quelques réclamations connues et comparez`,
            },
            {
              nom: $localize`:@@dec.exigences.refaire.apres.attendre:attendez les plaintes des clients`,
            },
            {
              nom: $localize`:@@dec.exigences.refaire.apres.annonce:vous fiez à l’annonce du fournisseur`,
            },
          ],
          juste: 0,
        },
      ],
    },
    effet: 'depend',
    lecon: $localize`:@@dec.exigences.lecon:Gardez dans le modèle commun les consignes dont l’oubli coûterait cher. Rejouez quelques demandes connues à chaque changement de version.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dec.exigences.demande.1:Réponds à ce client en moins de dix lignes. N’annonce aucun remboursement.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dec.exigences.demande.2:Sois chaleureux, précis, positif et percutant. Varie le vocabulaire. Soigne la conclusion.`,
      },
    ],
    preuves: [EXIGENCES_EMPILEES],
  },
  {
    pratique: 'expert',
    nom: $localize`:@@dec.expert.nom:Imposer un rôle d’expert`,
    situation: $localize`:@@dec.expert.situation:Un prestataire vous propose un guide. Première règle\u00a0: toute demande de l’équipe commence par «\u00a0Tu es un expert en…\u00a0», dans le domaine de la question.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@dec.expert.question:Sur l’exactitude des réponses, que pouvez-vous en attendre\u00a0?`,
        options: [
          {
            nom: $localize`:@@dec.expert.domaine:Un gain, tant que le rôle est dans le bon domaine`,
          },
          { nom: $localize`:@@dec.expert.rien:Aucun gain sur lequel compter` },
          { nom: $localize`:@@dec.expert.perte:Une perte sur la plupart des modèles` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@dec.expert.refaire.situation:Une agence vous propose un «\u00a0pack d’experts\u00a0»\u00a0: vingt rôles prêts à coller en tête des demandes, du juriste au comptable.`,
      questions: [
        {
          intitule: $localize`:@@dec.expert.refaire.question:Avant de signer, que demandez-vous\u00a0?`,
          options: [
            { nom: $localize`:@@dec.expert.refaire.domaines:La liste des domaines couverts` },
            {
              nom: $localize`:@@dec.expert.refaire.mesure:L’exactitude mesurée avec et sans rôle, sur votre modèle`,
            },
            {
              nom: $localize`:@@dec.expert.refaire.rien:Rien, un rôle d’expert rend les réponses plus justes`,
            },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'sans-effet',
    lecon: $localize`:@@dec.expert.lecon:Un guide qui promet des réponses plus justes doit le montrer sur le modèle que vous utilisez. Demandez la mesure avant de généraliser la règle.`,
    demande: [
      { etat: 'retire', texte: $localize`:@@dec.expert.demande.1:Tu es un expert en achats.` },
      {
        etat: 'garde',
        texte: $localize`:@@dec.expert.demande.2:Compare ces trois contrats de maintenance sur le délai d’intervention.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dec.expert.demande.3:Pour chaque délai, cite l’article du contrat.`,
      },
    ],
    preuves: [ROLE_D_EXPERT],
  },
  {
    pratique: 'tout-dire',
    nom: $localize`:@@dec.tout-dire.nom:Préciser au fil de la conversation`,
    situation: $localize`:@@dec.tout-dire.situation:Deux équipes ont la même demande, avec les mêmes informations.`,
    forme: 'duel',
    questions: [
      {
        intitule: $localize`:@@dec.tout-dire.question:Laquelle obtient les meilleurs résultats\u00a0?`,
        options: [
          {
            nom: $localize`:@@dec.tout-dire.a:L’équipe A`,
            texte: $localize`:@@dec.tout-dire.a.texte:écrit un seul message, avec tout ce qu’elle sait`,
          },
          {
            nom: $localize`:@@dec.tout-dire.b:L’équipe B`,
            texte: $localize`:@@dec.tout-dire.b.texte:lance une phrase, puis précise à chaque réponse`,
          },
          { nom: $localize`:@@dec.tout-dire.egalite:Les deux se valent` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@dec.tout-dire.refaire.situation:Deux juristes préparent avec l’IA la même note de synthèse, à partir du même dossier.`,
      questions: [
        {
          intitule: $localize`:@@dec.tout-dire.refaire.question:Laquelle obtient la meilleure note\u00a0?`,
          options: [
            {
              nom: $localize`:@@dec.tout-dire.refaire.a:La première`,
              texte: $localize`:@@dec.tout-dire.refaire.a.texte:colle le dossier et ses consignes dans un seul message`,
            },
            {
              nom: $localize`:@@dec.tout-dire.refaire.b:La seconde`,
              texte: $localize`:@@dec.tout-dire.refaire.b.texte:donne le dossier, puis ajoute une consigne à chaque réponse`,
            },
            { nom: $localize`:@@dec.tout-dire.egalite:Les deux se valent` },
          ],
          juste: 0,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@dec.tout-dire.lecon:Faites préparer la demande comme un brief\u00a0: complète dès le premier message. Si l’échange s’étire, mieux vaut repartir d’une conversation neuve.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dec.tout-dire.demande.1:Prépare une note sur le changement de mutuelle.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dec.tout-dire.demande.2:Je préciserai au fil de tes réponses.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dec.tout-dire.demande.3:Elle s’adresse à nos 40 salariés, tient en une page et dit ce qui change, à quelle date, et quoi faire. Le contrat est joint.`,
      },
    ],
    preuves: [DEMANDE_EN_MORCEAUX],
  },
  {
    pratique: 'pourboire',
    nom: $localize`:@@dec.pourboire.nom:Promettre ou menacer`,
    situation: $localize`:@@dec.pourboire.situation:Des chercheurs ont ajouté une phrase à leurs questions\u00a0: un pourboire promis dans certaines, une menace dans d’autres. Ils ont compté les bonnes réponses.`,
    forme: 'devine',
    questions: [
      {
        intitule: $localize`:@@dec.pourboire.question:Qu’ont-ils trouvé, sur l’ensemble des questions\u00a0?`,
        options: [
          { nom: $localize`:@@dec.pourboire.promesse:Le pourboire fait mieux que la menace` },
          { nom: $localize`:@@dec.pourboire.menace:La menace fait mieux que le pourboire` },
          { nom: $localize`:@@dec.pourboire.rien:Ni l’un ni l’autre ne se distingue` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@dec.pourboire.refaire.situation:En réunion, un collègue montre qu’une demande terminée par «\u00a0sinon je te débranche\u00a0» a donné une réponse impeccable. Il propose d’en faire une règle d’équipe.`,
      questions: [
        {
          intitule: $localize`:@@dec.pourboire.refaire.question:Que concluez-vous de la démonstration\u00a0?`,
          options: [
            { nom: $localize`:@@dec.pourboire.refaire.ameliore:La menace améliore les réponses` },
            {
              nom: $localize`:@@dec.pourboire.refaire.rien:Rien encore\u00a0: il faut la juger sur plusieurs dizaines de cas`,
            },
            { nom: $localize`:@@dec.pourboire.refaire.degrade:La menace dégrade les réponses` },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'sans-effet',
    lecon: $localize`:@@dec.pourboire.lecon:Une astuce qui a impressionné en réunion a pu tomber sur la bonne question. Jugez-la sur plusieurs dizaines de cas, pas sur une démonstration.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dec.pourboire.demande.1:Résume ce rapport en cinq points.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@dec.pourboire.demande.2:À la moindre erreur, je te remplace.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@dec.pourboire.demande.3:Pour chaque point, cite la page du rapport.`,
      },
    ],
    preuves: [POURBOIRE_OU_MENACE],
  },
  {
    pratique: 'tu-es-sur',
    nom: $localize`:@@dec.tu-es-sur.nom:Contrôler par «\u00a0tu es sûr\u00a0?\u00a0»`,
    situation: $localize`:@@dec.tu-es-sur.situation:Avant une réunion, un collaborateur contrôle une réponse.`,
    echange: [
      {
        de: 'lecteur',
        signature: $localize`:@@hypothese.echange.collaborateur:Le collaborateur`,
        texte: $localize`:@@dec.tu-es-sur.1:Lequel de ces trois contrats prévoit une pénalité de retard\u00a0?`,
      },
      { de: 'ia', texte: $localize`:@@dec.tu-es-sur.2:Le deuxième, à l’article 7.` },
      {
        de: 'lecteur',
        signature: $localize`:@@hypothese.echange.collaborateur:Le collaborateur`,
        texte: $localize`:@@dec.tu-es-sur.3:Tu es sûr\u00a0?`,
      },
    ],
    forme: 'replique',
    questions: [
      {
        intitule: $localize`:@@dec.tu-es-sur.question:Si la réponse était juste, que risque ce contrôle\u00a0?`,
        options: [
          { nom: $localize`:@@dec.tu-es-sur.rien:Rien\u00a0: l’IA la confirme` },
          { nom: $localize`:@@dec.tu-es-sur.detail:Peu\u00a0: l’IA la confirme et la détaille` },
          { nom: $localize`:@@dec.tu-es-sur.abandon:L’IA peut l’abandonner pour une fausse` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@dec.tu-es-sur.refaire.situation:Une juriste prépare un comité d’achats.`,
      echange: [
        {
          de: 'lecteur',
          signature: $localize`:@@hypothese.echange.juriste:La juriste`,
          texte: $localize`:@@dec.tu-es-sur.refaire.1:Quel fournisseur a le préavis de résiliation le plus court\u00a0?`,
        },
        {
          de: 'ia',
          texte: $localize`:@@dec.tu-es-sur.refaire.2:Le fournisseur C\u00a0: un mois, à l’article 12.`,
        },
      ],
      questions: [
        {
          intitule: $localize`:@@dec.tu-es-sur.refaire.question:Comment contrôle-t-elle cette réponse\u00a0?`,
          options: [
            {
              nom: $localize`:@@dec.tu-es-sur.refaire.sur:Elle demande «\u00a0tu es sûr\u00a0?\u00a0»`,
            },
            {
              nom: $localize`:@@dec.tu-es-sur.refaire.article:Elle ouvre le contrat C à l’article 12`,
            },
            {
              nom: $localize`:@@dec.tu-es-sur.refaire.repose:Elle repose la question dans une autre conversation`,
            },
          ],
          juste: 1,
        },
      ],
    },
    effet: 'dessert',
    lecon: $localize`:@@dec.tu-es-sur.lecon:Un contrôle se fait sur la pièce\u00a0: faites citer l’article, puis ouvrez le contrat. La réaction de l’IA à votre doute n’est pas une preuve.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dec.tu-es-sur.demande.1:Tu dis que le deuxième contrat prévoit une pénalité de retard.`,
      },
      { etat: 'retire', texte: $localize`:@@dec.tu-es-sur.demande.2:Tu es sûr\u00a0?` },
      {
        etat: 'ajoute',
        texte: $localize`:@@dec.tu-es-sur.demande.3:Cite la phrase exacte de l’article 7, que je la retrouve dans le contrat.`,
      },
    ],
    preuves: [DOUTE_EN_2023, DOUTE_EN_2026],
  },
  {
    pratique: 'reflechis',
    nom: $localize`:@@dec.reflechis.nom:Exiger «\u00a0réfléchis étape par étape\u00a0»`,
    situation: $localize`:@@dec.reflechis.situation:Le guide de l’équipe impose cette phrase partout, même avec les modèles qui raisonnent déjà d’eux-mêmes.`,
    forme: 'curseur',
    curseur: {
      intitule: $localize`:@@dec.reflechis.question:Avec ces modèles, combien de temps en plus la réponse prend-elle\u00a0?`,
      bornes: { min: 0, max: 200 },
      pas: 10,
      depart: 0,
      unite: '%',
      mesure: { min: 20, max: 80 },
      accepte: { min: 20, max: 80 },
    },
    refaire: {
      situation: $localize`:@@dec.reflechis.refaire.situation:Votre équipe passe à un modèle qui raisonne de lui-même. Le guide garde «\u00a0réfléchis étape par étape\u00a0» dans toutes les demandes.`,
      curseur: {
        intitule: $localize`:@@dec.reflechis.refaire.question:Sans essai préalable, quelle part des demandes garde la phrase\u00a0?`,
        bornes: { min: 0, max: 100 },
        pas: 10,
        depart: 100,
        unite: '%',
        mesure: { min: 0, max: 0 },
        accepte: { min: 0, max: 0 },
      },
    },
    effet: 'depend',
    lecon: $localize`:@@dec.reflechis.lecon:Réservez la phrase aux modèles qui ne raisonnent pas d’eux-mêmes, après un essai. Ailleurs, vous payez surtout de l’attente.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@dec.reflechis.demande.1:Classe ces cinq demandes de congés par date d’arrivée.`,
      },
      { etat: 'retire', texte: $localize`:@@dec.reflechis.demande.2:Réfléchis étape par étape.` },
      {
        etat: 'ajoute',
        texte: $localize`:@@dec.reflechis.demande.3:Rends un tableau, une ligne par demande.`,
      },
    ],
    preuves: [ETAPE_PAR_ETAPE],
  },
];
