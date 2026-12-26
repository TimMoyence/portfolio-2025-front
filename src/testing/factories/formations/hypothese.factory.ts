import type {
  Curseur,
  Etude,
  HypotheseAOptions,
  HypotheseAuCurseur,
} from '../../../app/features/formations/en-ligne/hypotheses/hypothese.model';

function buildEtude(surcharge: Partial<Etude> = {}): Etude {
  return {
    titre: 'Une étude d’essai',
    lien: 'https://arxiv.org/abs/2512.05858',
    date: '2025-12-05',
    modeles: '6 modèles d’essai',
    ...surcharge,
  };
}

const COMMUN = {
  pratique: 'expert',
  nom: 'Jouer l’expert',
  situation: 'Deux demandes, une seule question.',
  effet: 'sans-effet',
  lecon: 'Décrivez votre situation.',
  demande: [
    { etat: 'garde', texte: 'Aide-moi à choisir un vélo.' },
    { etat: 'ajoute', texte: 'Je fais dix kilomètres par jour.' },
  ],
  preuves: [
    {
      etude: buildEtude(),
      chiffre: '498 questions',
      sujet: 'sans gain fiable',
      schema: { barres: [{ nom: 'Questions posées', valeur: '498' }] },
      mesure: '498 questions, aucun gain fiable.',
      limite: 'Le ton n’est pas mesuré.',
    },
  ],
} as const;

const question = (intitule: string, juste: number) => ({
  intitule,
  options: [{ nom: 'La première' }, { nom: 'La seconde' }, { nom: 'Aucune différence' }],
  juste,
});

export function buildDuel(surcharge: Partial<HypotheseAOptions> = {}): HypotheseAOptions {
  return {
    ...COMMUN,
    forme: 'duel',
    questions: [question('Laquelle répond juste le plus souvent ?', 2)],
    refaire: {
      situation: 'Deux autres demandes, une autre question.',
      questions: [question('Laquelle donne la bonne date ?', 2)],
    },
    ...surcharge,
  };
}

export function buildCadrans(surcharge: Partial<HypotheseAOptions> = {}): HypotheseAOptions {
  return {
    ...COMMUN,
    pratique: 'reflechis',
    nom: 'Écrire « réfléchis étape par étape »',
    forme: 'cadrans',
    questions: [
      {
        intitule: 'Les bonnes réponses sont',
        options: [
          { nom: 'plus nombreuses' },
          { nom: 'aussi nombreuses' },
          { nom: 'moins nombreuses' },
        ],
        juste: 1,
      },
      {
        intitule: 'Le temps de réponse est',
        options: [{ nom: 'plus court' }, { nom: 'inchangé' }, { nom: 'plus long' }],
        juste: 2,
      },
    ],
    refaire: {
      situation: 'Votre IA affiche déjà sa réflexion.',
      questions: [
        question('Pour la justesse, la phrase', 1),
        question('Pour l’attente, la phrase', 2),
      ],
    },
    ...surcharge,
  };
}

export function buildCurseur(surcharge: Partial<Curseur> = {}): HypotheseAuCurseur {
  return {
    ...COMMUN,
    pratique: 'tout-dire',
    nom: 'Tout dire au départ',
    effet: 'aide',
    forme: 'curseur',
    curseur: {
      intitule: 'De combien la réussite baisse-t-elle ?',
      bornes: { min: 0, max: 100 },
      pas: 5,
      depart: 0,
      unite: '%',
      mesure: { min: 39, max: 39 },
      accepte: { min: 35, max: 45 },
      ...surcharge,
    },
    refaire: {
      situation: 'Vos informations sont arrivées une par une.',
      curseur: {
        intitule: 'Quelle part mettez-vous dans le premier message ?',
        bornes: { min: 0, max: 100 },
        pas: 25,
        depart: 0,
        unite: '%',
        mesure: { min: 100, max: 100 },
        accepte: { min: 100, max: 100 },
      },
    },
  };
}
