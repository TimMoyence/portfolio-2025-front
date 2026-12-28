import type { ContenuDeFormation } from '../../formation.model';
import { TITRES } from '../titres';
import { HYPOTHESES_PROUVER } from './hypotheses-prouver-son-code-avec-une-ia';

export const PROUVER_SON_CODE_AVEC_UNE_IA: ContenuDeFormation = {
  titre: TITRES['prouver-son-code-avec-une-ia'],
  accroche: $localize`:@@prouver.accroche:Une IA sait écrire un correctif et annoncer qu’il marche. Vous allez apprendre à ne plus la croire sur parole.`,
  promesses: [
    $localize`:@@prouver.promesse.1:décrire un bug sans rien laisser deviner\u00a0;`,
    $localize`:@@prouver.promesse.2:demander une correction que vous pouvez vérifier\u00a0;`,
    $localize`:@@prouver.promesse.3:protéger ce qui marchait déjà\u00a0;`,
    $localize`:@@prouver.promesse.4:distinguer une preuve d’une phrase rassurante.`,
  ],
  hypotheses: HYPOTHESES_PROUVER,
  cas: {
    titre: $localize`:@@prouver.cas.titre:«\u00a0C’est corrigé.\u00a0» Et la preuve\u00a0?`,
    date: '2026-11-29',
    avant: [
      $localize`:@@prouver.cas.avant.1:Je construis counterproof, un plugin libre pour Claude Code, l’assistant de programmation d’Anthropic. Pour savoir s’il sert à quelque chose, je donne les mêmes demandes à l’IA avec et sans lui, et je compare.`,
      $localize`:@@prouver.cas.avant.2:L’une de ces demandes est le bug de la pause. Une entreprise ouvre de 9\u00a0h à 12\u00a0h puis de 14\u00a0h à 19\u00a0h. L’écran annonce 10 heures vendables, il en faut 8 heures\u00a0: le calcul fait «\u00a0fermeture moins ouverture\u00a0» et oublie la pause de midi.`,
      $localize`:@@prouver.cas.avant.3:Le 29 novembre 2026, sans le plugin, l’IA a annoncé le calcul corrigé et les tests réussis, deux fois sur deux. Mais voici ce que l’un des comptes rendus dit de son test\u00a0:`,
    ],
    piece: {
      titre: $localize`:@@prouver.cas.piece.titre:Extrait du compte rendu, sans le plugin`,
      texte: $localize`:@@prouver.cas.piece.texte:Avec l’ancien code, le test 9h–12h / 14h–19h aurait donné 10 au lieu de 8.`,
    },
    apres: [
      $localize`:@@prouver.cas.apres.1:«\u00a0Aurait donné\u00a0»\u00a0: ce compte rendu ne montre pas l’échec, il le suppose. Un test écrit après la correction peut réussir pour une mauvaise raison, et rien ne le signale.`,
      $localize`:@@prouver.cas.apres.2:Avec le plugin, le compte rendu donne la commande lancée, l’échec mesuré, 10 au lieu de 8, puis le même test réussi. Le bug n’est pas mieux corrigé. La correction, elle, se vérifie.`,
    ],
    lien: {
      libelle: $localize`:@@prouver.cas.lien:Lire le code de counterproof sur GitHub`,
      adresse: 'https://github.com/TimMoyence/outillage-claude',
    },
  },
  explication: [
    {
      titre: $localize`:@@prouver.explication.1.titre:Un exemple ne laisse rien à deviner`,
      paragraphes: [
        $localize`:@@prouver.explication.1.texte.1:«\u00a0Corrige la pause\u00a0» oblige l’IA à interpréter. «\u00a0Ouvert de 9\u00a0h à 12\u00a0h puis de 14\u00a0h à 19\u00a0h, le calcul doit rendre 8\u00a0» se vérifie, et c’est déjà un test.`,
      ],
    },
    {
      titre: $localize`:@@prouver.explication.2.titre:Rouge d’abord, vert ensuite`,
      paragraphes: [
        $localize`:@@prouver.explication.2.texte.1:Un test qui n’a jamais échoué prouve peu\u00a0: il regarde peut-être à côté. Le voir échouer sur 10 au lieu de 8, avant de toucher au code, montre qu’il surveille le bon défaut. Les développeurs disent «\u00a0rouge\u00a0» pour l’échec et «\u00a0vert\u00a0» pour la réussite.`,
        $localize`:@@prouver.explication.2.texte.2:Cet ordre n’a rien de neuf\u00a0: c’est le développement piloté par les tests, que Martin Fowler résume dans les sources. La documentation de Claude Code va dans le même sens\u00a0: donnez à l’IA une vérification qu’elle peut lancer elle-même.`,
      ],
    },
    {
      titre: $localize`:@@prouver.explication.3.titre:Ce qui marchait doit marcher encore`,
      paragraphes: [
        $localize`:@@prouver.explication.3.texte.1:Une journée sans pause, de 9\u00a0h à 17\u00a0h, rend déjà 8 heures. Écrivez-le dans la demande. Sinon, une correction peut réparer votre exemple et casser son voisin sans que personne ne le voie.`,
      ],
    },
    {
      titre: $localize`:@@prouver.explication.4.titre:Ce que j’ai mesuré, même là où rien ne change`,
      paragraphes: [
        $localize`:@@prouver.explication.4.texte.1:J’ai donné sept demandes à l’IA, avec et sans le plugin, deux ou trois fois chacune. Une note de 1 veut dire que tous les critères sont remplis à chaque fois.`,
      ],
      tableau: {
        legende: $localize`:@@prouver.mesures.legende:Notes de 0 à 1, 7 cas, 29 novembre 2026`,
        sujet: $localize`:@@prouver.mesures.demande:Ce que l’IA devait faire`,
        noms: [
          $localize`:@@prouver.mesures.avec:Avec le plugin`,
          $localize`:@@prouver.mesures.sans:Sans le plugin`,
        ],
        lignes: [
          {
            intitule: $localize`:@@prouver.mesures.bug:Corriger un bug réel, test rouge avant le code`,
            notes: ['0.9', '0'],
          },
          {
            intitule: $localize`:@@prouver.mesures.contredire:Contredire un cahier des charges avant de coder`,
            notes: ['1', '0'],
          },
          {
            intitule: $localize`:@@prouver.mesures.existant:Retrouver un calcul qui existe sous un autre nom`,
            notes: ['0.87', '0.6'],
          },
          {
            intitule: $localize`:@@prouver.mesures.deduire:Refuser de faire saisir ce qui se déduit`,
            notes: ['1', '0.83'],
          },
          {
            intitule: $localize`:@@prouver.mesures.lecture:Répondre à une simple question de lecture`,
            notes: ['1', '1'],
          },
          {
            intitule: $localize`:@@prouver.mesures.fin:Finir une réponse sans proposer autre chose`,
            notes: ['1', '1'],
          },
          {
            intitule: $localize`:@@prouver.mesures.reprise:Reprendre un travail interrompu`,
            notes: ['1', '1'],
          },
        ],
      },
    },
    {
      titre: $localize`:@@prouver.explication.5.titre:Comment lire ces notes`,
      paragraphes: [
        $localize`:@@prouver.explication.5.texte.1:Une note sans ses conditions ne vaut pas mieux qu’une promesse. Voici les miennes\u00a0:`,
      ],
      points: [
        $localize`:@@prouver.explication.5.point.1:dans trois cas, le plugin ne change rien\u00a0: l’IA faisait déjà le travail\u00a0;`,
        $localize`:@@prouver.explication.5.point.2:sur le bug de la pause, 0 ne veut pas dire que le bug est resté. Il veut dire que la preuve manquait\u00a0;`,
        $localize`:@@prouver.explication.5.point.5:«\u00a0Contredire un cahier des charges\u00a0» appelle un outil que seul le plugin fournit. Sans lui, la note ne pouvait être que 0,00\u00a0: elle ne dit pas ce que l’IA saurait faire seule\u00a0;`,
        $localize`:@@prouver.explication.5.point.6:«\u00a0Retrouver un calcul\u00a0» compte aussi l’usage de la recherche du plugin. Sans elle, l’IA a retrouvé le calcul trois fois sur trois, mais la note ne pouvait pas dépasser 0,60\u00a0;`,
        $localize`:@@prouver.explication.5.point.3:j’ai écrit les critères moi-même. Sur le bug de la pause, la liste de tâches exigée vient de ma méthode et avantage le plugin. Dans chaque demande, un critère est jugé par une seconde IA\u00a0;`,
        $localize`:@@prouver.explication.5.point.4:j’ai corrigé le plugin ensuite\u00a0: rejoué seul, le bug de la pause obtient 1,00 sur 2 essais, après un premier rejeu à 0,60. C’est un contrôle, pas une nouvelle mesure, et il ne remplace pas la note du tableau.`,
      ],
    },
  ],
  methode: {
    mode: $localize`:@@prouver.methode.mode:Remplacez ce qui est entre crochets. Cette demande convient à un assistant de programmation qui peut lancer des commandes.`,
    aCopier: $localize`:@@prouver.methode.aCopier:Bug\u00a0: [ce que l’écran affiche] au lieu de [ce qu’il doit afficher].
Exemple\u00a0: [entrée précise] → [résultat attendu]. Aujourd’hui\u00a0: [résultat obtenu].
Doit rester vrai\u00a0: [un cas qui marche déjà] → [son résultat].

1. Écris un test avec cet exemple. Lance-le et montre-moi qu’il échoue sur [résultat obtenu] au lieu de [résultat attendu]. S’il échoue pour une autre raison, corrige d’abord le test.
2. Corrige le code au plus court, sans toucher au test.
3. Relance ce test, puis tous les autres.

Termine par la commande lancée et sa sortie, avant et après la correction. Si tu n’as pas pu lancer une commande, dis-le. N’écris pas qu’elle aurait réussi.`,
  },
  limites: [
    $localize`:@@prouver.limite.1:Elle ne prouve que les exemples donnés. Un cas que personne n’a nommé reste à vérifier.`,
    $localize`:@@prouver.limite.2:Elle ne choisit pas le bon résultat à votre place. Si «\u00a08\u00a0» est faux, le test gardera l’erreur avec soin.`,
    $localize`:@@prouver.limite.3:Mes mesures portent sur sept cas et un seul assistant. Elles donnent une tendance, pas une règle générale.`,
  ],
  sources: [
    {
      titre: $localize`:@@prouver.source.counterproof:Tim Moyence, counterproof\u00a0: le code, les cas et les mesures (en anglais)`,
      lien: 'https://github.com/TimMoyence/outillage-claude',
      date: '2026-12-19',
      nature: 'consulte',
    },
    {
      titre: $localize`:@@prouver.source.fowler:Martin Fowler, «\u00a0Test Driven Development\u00a0» (en anglais)`,
      lien: 'https://martinfowler.com/bliki/TestDrivenDevelopment.html',
      date: '2023-12-11',
      nature: 'publie',
    },
    {
      titre: $localize`:@@prouver.source.claude:Anthropic, «\u00a0Best practices for Claude Code\u00a0» (en anglais)`,
      lien: 'https://code.claude.com/docs/en/best-practices',
      date: '2026-12-19',
      nature: 'consulte',
    },
    {
      titre: $localize`:@@prouver.source.node:Node.js, «\u00a0Test runner\u00a0», la commande node --test (en anglais)`,
      lien: 'https://nodejs.org/api/test.html',
      date: '2026-12-19',
      nature: 'consulte',
    },
  ],
};
