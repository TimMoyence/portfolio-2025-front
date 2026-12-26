import type { Hypothese } from '../../hypotheses/hypothese.model';

export const HYPOTHESES_AUDIT_SEO: readonly Hypothese[] = [
  {
    pratique: 'peu-montree',
    montre: 'pratique',
    nom: $localize`:@@seo.montree.nom:Une page que Google montre peu`,
    situation: $localize`:@@seo.montree.situation:En trois mois, la Search Console compte 40 impressions pour votre page «\u00a0Ravalement de façade\u00a0»\u00a0: Google l’a montrée 40 fois. Le chiffre est inventé pour l’exercice.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@seo.montree.question:Que reprenez-vous en premier\u00a0?`,
        options: [
          { nom: $localize`:@@seo.montree.titre:Le titre affiché par Google` },
          { nom: $localize`:@@seo.montree.contenu:Le contenu, avec les mots de vos clients` },
          { nom: $localize`:@@seo.montree.rien:Rien\u00a0: trois mois ne suffisent pas` },
        ],
        juste: 1,
      },
    ],
    refaire: {
      situation: $localize`:@@seo.montree.refaire.situation:La page «\u00a0Séminaires\u00a0» d’un gîte a eu 25 impressions en trois mois. Ses clients, eux, demandent «\u00a0une salle de réunion à la campagne\u00a0». Le chiffre est inventé pour l’exercice.`,
      questions: [
        {
          intitule: $localize`:@@seo.montree.refaire.question:Par quoi commence-t-il\u00a0?`,
          options: [
            {
              nom: $localize`:@@seo.montree.refaire.decrire:Décrire la salle dans la page, avec les mots des clients`,
            },
            { nom: $localize`:@@seo.montree.refaire.raccourcir:Raccourcir le titre` },
            { nom: $localize`:@@seo.montree.refaire.photo:Changer la photo de la salle` },
          ],
          juste: 0,
        },
      ],
    },
    lecon: $localize`:@@seo.montree.lecon:Notez les questions que vos clients vous posent, telles qu’ils les disent, puis répondez-y dans la page.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@seo.montree.demande.1:Voici ma page «\u00a0Ravalement de façade\u00a0» et dix questions de mes clients.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@seo.montree.demande.2:Trouve un titre plus accrocheur.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@seo.montree.demande.3:Dis-moi à quelles questions elle ne répond pas, et quels mots de mes clients n’y figurent jamais.`,
      },
    ],
    preuves: [],
  },
  {
    pratique: 'mal-placee',
    montre: 'pratique',
    nom: $localize`:@@seo.placee.nom:Une page montrée très loin`,
    situation: $localize`:@@seo.placee.situation:Les recherches qui affichent cette page lui correspondent. Voici ses chiffres, inventés pour l’exercice.`,
    piece: {
      titre: $localize`:@@seo.placee.piece:La page «\u00a0Devis de toiture\u00a0», sur trois mois`,
      texte: $localize`:@@seo.placee.piece.texte:1\u00a0800 impressions
4 clics
Position moyenne 24`,
    },
    forme: 'inspection',
    questions: [
      {
        intitule: $localize`:@@seo.placee.question:Que reprenez-vous en premier\u00a0?`,
        options: [
          {
            nom: $localize`:@@seo.placee.contenu:Le contenu, pour qu’il soit plus utile que celui des pages devant`,
          },
          { nom: $localize`:@@seo.placee.titre:Le titre, pour attirer le clic` },
          { nom: $localize`:@@seo.placee.description:La description, pour donner envie` },
        ],
        juste: 0,
      },
    ],
    refaire: {
      situation: $localize`:@@seo.placee.refaire.situation:Pour «\u00a0location vélo Rezé\u00a0», un loueur lit 900 impressions, 2 clics et une position moyenne de 31. Sa page tient en trois lignes. Les chiffres sont inventés pour l’exercice.`,
      questions: [
        {
          intitule: $localize`:@@seo.placee.refaire.question:Que fait-il d’abord\u00a0?`,
          options: [
            { nom: $localize`:@@seo.placee.refaire.titres:Il essaie trois titres` },
            { nom: $localize`:@@seo.placee.refaire.description:Il réécrit la description` },
            {
              nom: $localize`:@@seo.placee.refaire.tarifs:Il ajoute les tarifs, les horaires et les tailles de vélos`,
            },
          ],
          juste: 2,
        },
      ],
    },
    lecon: $localize`:@@seo.placee.lecon:Un titre ne sert qu’à ceux qui voient le lien. Faites d’abord remonter la page.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@seo.placee.demande.1:Voici ma page «\u00a0Devis de toiture\u00a0» et les trois pages classées devant.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@seo.placee.demande.2:Écris une description plus vendeuse.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@seo.placee.demande.3:Dis-moi ce qu’elles expliquent à un client et que la mienne ne dit pas.`,
      },
    ],
    preuves: [],
  },
  {
    pratique: 'peu-choisie',
    montre: 'pratique',
    nom: $localize`:@@seo.choisie.nom:Une page bien placée, sans clic`,
    situation: $localize`:@@seo.choisie.situation:Votre page «\u00a0Cours de poterie\u00a0» a été montrée 1\u00a0200 fois en trois mois, à la position 4, pour des recherches qui lui correspondent. Elle a reçu 5 clics. Les chiffres sont inventés pour l’exercice.`,
    forme: 'cas',
    questions: [
      {
        intitule: $localize`:@@seo.choisie.question:Que reprenez-vous en premier\u00a0?`,
        options: [
          { nom: $localize`:@@seo.choisie.contenu:Le contenu de la page` },
          { nom: $localize`:@@seo.choisie.photos:Les photos de la page` },
          { nom: $localize`:@@seo.choisie.titre:Le titre, puis la description` },
        ],
        juste: 2,
      },
    ],
    refaire: {
      situation: $localize`:@@seo.choisie.refaire.situation:Pour «\u00a0buffet froid mariage\u00a0», la page d’un traiteur a 1\u00a0100 impressions, 3 clics et une position moyenne de 3. Google affiche le titre «\u00a0Nos prestations\u00a0». Les chiffres sont inventés pour l’exercice.`,
      questions: [
        {
          intitule: $localize`:@@seo.choisie.refaire.question:Que change-t-il d’abord\u00a0?`,
          options: [
            { nom: $localize`:@@seo.choisie.refaire.menus:Les menus présentés dans la page` },
            {
              nom: $localize`:@@seo.choisie.refaire.prestations:«\u00a0Nos prestations\u00a0», pour annoncer un buffet de mariage`,
            },
            { nom: $localize`:@@seo.choisie.refaire.rien:Rien\u00a0: la position 3 suffit` },
          ],
          juste: 1,
        },
      ],
    },
    lecon: $localize`:@@seo.choisie.lecon:Écrivez ce que le lecteur trouvera, avec les mots de sa recherche. Ne changez rien d’autre en même temps\u00a0: vous saurez ce qui a servi.`,
    demande: [
      {
        etat: 'garde',
        texte: $localize`:@@seo.choisie.demande.1:Voici le titre de ma page «\u00a0Cours de poterie\u00a0» et les recherches qui l’affichent.`,
      },
      {
        etat: 'retire',
        texte: $localize`:@@seo.choisie.demande.2:Rends-le plus accrocheur.`,
      },
      {
        etat: 'ajoute',
        texte: $localize`:@@seo.choisie.demande.3:Propose trois titres qui disent ce qu’un débutant saura faire à la fin, avec les mots de ces recherches.`,
      },
    ],
    preuves: [],
  },
];
