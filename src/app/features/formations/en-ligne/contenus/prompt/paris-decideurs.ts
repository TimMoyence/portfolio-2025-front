import type { Pari } from '../../paris/pari.model';
import {
  DEMANDE_EN_MORCEAUX,
  DOUTE_EN_2023,
  DOUTE_EN_2026,
  ETAPE_PAR_ETAPE,
  EXIGENCES_EMPILEES,
  POURBOIRE_OU_MENACE,
  ROLE_D_EXPERT,
} from './preuves';

export const PARIS_DECIDEURS: readonly Pari[] = [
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
    effet: 'depend',
    lecon: $localize`:@@dec.exigences.lecon:Gardez dans le modèle commun les consignes dont l’oubli coûterait cher. Rejouez quelques demandes connues à chaque changement de version.`,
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
    effet: 'sans-effet',
    lecon: $localize`:@@dec.expert.lecon:Un guide qui promet des réponses plus justes doit le montrer sur le modèle que vous utilisez. Demandez la mesure avant de généraliser la règle.`,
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
    effet: 'dessert',
    lecon: $localize`:@@dec.tout-dire.lecon:Faites préparer la demande comme un brief\u00a0: complète dès le premier message. Si l’échange s’étire, mieux vaut repartir d’une conversation neuve.`,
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
    effet: 'sans-effet',
    lecon: $localize`:@@dec.pourboire.lecon:Une astuce qui a impressionné en réunion a pu tomber sur la bonne question. Jugez-la sur plusieurs dizaines de cas, pas sur une démonstration.`,
    preuves: [POURBOIRE_OU_MENACE],
  },
  {
    pratique: 'tu-es-sur',
    nom: $localize`:@@dec.tu-es-sur.nom:Contrôler par «\u00a0tu es sûr\u00a0?\u00a0»`,
    situation: $localize`:@@dec.tu-es-sur.situation:Avant une réunion, un collaborateur contrôle une réponse.`,
    echange: [
      {
        de: 'lecteur',
        texte: $localize`:@@dec.tu-es-sur.1:Lequel de ces trois contrats prévoit une pénalité de retard\u00a0?`,
      },
      { de: 'ia', texte: $localize`:@@dec.tu-es-sur.2:Le deuxième, à l’article 7.` },
      { de: 'lecteur', texte: $localize`:@@dec.tu-es-sur.3:Tu es sûr\u00a0?` },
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
    effet: 'dessert',
    lecon: $localize`:@@dec.tu-es-sur.lecon:Un contrôle se fait sur la pièce\u00a0: faites citer l’article, puis ouvrez le contrat. La réaction de l’IA à votre doute n’est pas une preuve.`,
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
    effet: 'depend',
    lecon: $localize`:@@dec.reflechis.lecon:Réservez la phrase aux modèles qui ne raisonnent pas d’eux-mêmes, après un essai. Ailleurs, vous payez surtout de l’attente.`,
    preuves: [ETAPE_PAR_ETAPE],
  },
];
