import type { ContenuDeFormation } from '../../formation.model';
import { TITRES } from '../titres';

export const AUDIT_SEO_DIY: ContenuDeFormation = {
  titre: TITRES['audit-seo-diy'],
  accroche: $localize`:@@trouve.accroche:Être sur Google ne suffit pas\u00a0: il faut être montré pour la bonne recherche, puis être choisi. Vous allez lire vos propres chiffres et corriger ce qui retient le clic.`,
  promesses: [
    $localize`:@@trouve.promesse.1:lire les quatre chiffres de la Search Console sans leur faire dire plus\u00a0;`,
    $localize`:@@trouve.promesse.2:distinguer une page que Google montre peu d’une page que personne ne choisit\u00a0;`,
    $localize`:@@trouve.promesse.3:écrire un titre qui annonce un résultat\u00a0;`,
    $localize`:@@trouve.promesse.4:vérifier, un mois plus tard, si votre changement a servi.`,
  ],
  cas: {
    titre: $localize`:@@trouve.cas.titre:Mes formations, montrées 2\u00a0930 fois et choisies 3 fois`,
    date: '2026-12-17',
    avant: [
      $localize`:@@trouve.cas.avant.1:La Search Console est l’outil gratuit où Google montre au propriétaire d’un site comment ses pages apparaissent dans les recherches. J’y ai relevé les chiffres des pages de formation de ce site, du 18 septembre au 17 décembre 2026\u00a0:`,
    ],
    piece: {
      titre: $localize`:@@trouve.cas.piece.titre:Le relevé, asilidesign.fr`,
      texte: $localize`:@@trouve.cas.piece.texte:Toutes les pages de formation\u00a0: 2\u00a0930 impressions, 3 clics, position moyenne 10,7
Dont la page anglaise sur l’automatisation\u00a0: 2\u00a0098 impressions, 0 clic`,
    },
    apres: [
      $localize`:@@trouve.cas.apres.1:Trois clics pour 2\u00a0930 affichages\u00a0: environ un pour mille. Deux causes se mêlent. Vers la dixième place, peu de gens descendent jusqu’au lien. Et ceux qui le voient lisaient «\u00a05 workflows pour entrepreneurs\u00a0»\u00a0: mon plan de cours, pas ce qu’ils sauraient faire après.`,
      $localize`:@@trouve.cas.apres.2:J’ai donc réécrit ces formations, leurs titres et leurs descriptions en décembre 2026. Je ne sais pas encore si cela suffit. La réponse viendra des mêmes chiffres, relevés sur la même durée.`,
    ],
    lien: {
      libelle: $localize`:@@trouve.cas.lien:Voir comment ce site est construit`,
      adresse: '/projets/asilidesign',
    },
  },
  explication: [
    {
      titre: $localize`:@@trouve.explication.1.titre:Quatre chiffres, quatre questions`,
      paragraphes: [
        $localize`:@@trouve.explication.1.texte.1:La Search Console affiche quatre chiffres pour chaque page. Chacun répond à une question différente\u00a0:`,
      ],
      points: [
        $localize`:@@trouve.explication.1.point.1:les impressions\u00a0: combien de fois un lien vers la page a été montré\u00a0?`,
        $localize`:@@trouve.explication.1.point.2:les clics\u00a0: combien de fois ce lien a été choisi\u00a0?`,
        $localize`:@@trouve.explication.1.point.3:le taux de clic\u00a0: quelle part des impressions a donné un clic\u00a0?`,
        $localize`:@@trouve.explication.1.point.4:la position moyenne\u00a0: à quelle place le lien est-il apparu\u00a0? Cette moyenne mélange toutes les recherches. Regardez l’onglet des requêtes avant de conclure.`,
      ],
    },
    {
      titre: $localize`:@@trouve.explication.2.titre:Peu montré, peu choisi\u00a0: deux pannes différentes`,
      paragraphes: [
        $localize`:@@trouve.explication.2.texte.1:Si la page a peu d’impressions, Google ne la relie pas à ce que les gens cherchent. Le contenu manque, ou il emploie d’autres mots que vos clients. Un nouveau titre seul y changera peu.`,
        $localize`:@@trouve.explication.2.texte.2:Si elle a beaucoup d’impressions et peu de clics, regardez d’abord sa position. Bien placée, elle gagne à mieux se présenter\u00a0: titre, puis description. Plus bas, commencez par rendre le contenu plus utile que celui des pages classées devant.`,
      ],
      saisie: 'vos-chiffres',
    },
    {
      titre: $localize`:@@trouve.explication.3.titre:Un titre annonce un résultat`,
      paragraphes: [
        $localize`:@@trouve.explication.3.texte.1:Google conseille un titre descriptif, concis et propre à chaque page. Il ne fixe aucune longueur\u00a0: le titre est coupé selon la largeur de l’écran. Les 60 caractères de l’atelier sont un repère pratique, pas une règle de Google.`,
        $localize`:@@trouve.explication.3.texte.2:Dites ce que le lecteur saura faire, avec ses mots à lui. «\u00a05 workflows\u00a0» est mon vocabulaire. «\u00a0Trier ses mails sans perdre la main\u00a0» est le sien.`,
        $localize`:@@trouve.explication.3.texte.3:La description compte moins\u00a0: Google la reprend quand elle présente mieux la page que son contenu, et choisit sinon un extrait du texte.`,
      ],
    },
    {
      titre: $localize`:@@trouve.explication.4.titre:Attendre assez pour conclure`,
      paragraphes: [
        $localize`:@@trouve.explication.4.texte.1:Changez une chose à la fois et notez la date. Comparez ensuite 28 jours à 28 jours\u00a0: les mêmes jours de la semaine y sont comptés le même nombre de fois. Avec quelques dizaines d’impressions, un clic de plus ne prouve rien\u00a0: attendez d’en avoir davantage.`,
      ],
    },
  ],
  methode: {
    mode: $localize`:@@trouve.methode.mode:Ouvrez la Search Console, puis le rapport de performances. Remplissez cette fiche pour une seule page, celle qui compte le plus pour vous.`,
    aCopier: $localize`:@@trouve.methode.aCopier:Page\u00a0: [adresse]
Période\u00a0: du [date] au [date]

CE QUE JE LIS
Impressions\u00a0: [nombre]. Clics\u00a0: [nombre]. Position moyenne\u00a0: [nombre].
Les cinq recherches qui montrent le plus cette page\u00a0: [liste]

CE QUE J’EN CONCLUS, un seul choix
A. Peu montrée\u00a0: le contenu ne répond pas à ces recherches.
B. Montrée mais mal placée\u00a0: le contenu d’abord, le titre ensuite.
C. Bien placée mais peu choisie\u00a0: le titre, puis la description.

CE QUE JE CHANGE, une seule chose
Avant\u00a0: [texte actuel]
Après\u00a0: [ce que le lecteur saura faire, avec ses mots]
Date du changement\u00a0: [date]

CE QUE JE VÉRIFIE, 28 jours plus tard
Taux de clic et position, comparés aux 28 jours d’avant.
Je garde si [le taux de clic monte à position proche]. Sinon, je reviens à l’étape A, B ou C.`,
  },
  limites: [
    $localize`:@@trouve.limite.1:Elle ne garantit aucune place. Google décide, et vos concurrents améliorent aussi leurs pages.`,
    $localize`:@@trouve.limite.2:Elle ne dit pas ce que les visiteurs font ensuite. La Search Console s’arrête au clic\u00a0: comptez vous-même les appels et les demandes.`,
    $localize`:@@trouve.limite.3:Elle ne remplace pas un contrôle technique. Si une page n’apparaît nulle part, commencez par l’inspection d’URL de la Search Console.`,
  ],
  sources: [
    {
      titre: $localize`:@@trouve.source.mesures:Google, «\u00a0Que sont les impressions, les clics et la position\u00a0?\u00a0»`,
      lien: 'https://support.google.com/webmasters/answer/7042828?hl=fr',
      date: '2026-12-19',
      nature: 'consulte',
    },
    {
      titre: $localize`:@@trouve.source.titres:Google, «\u00a0Influencing your title links in search results\u00a0» (en anglais)`,
      lien: 'https://developers.google.com/search/docs/appearance/title-link',
      date: '2026-12-19',
      nature: 'consulte',
    },
    {
      titre: $localize`:@@trouve.source.extraits:Google, «\u00a0Control your snippets in search results\u00a0» (en anglais)`,
      lien: 'https://developers.google.com/search/docs/appearance/snippet',
      date: '2026-12-19',
      nature: 'consulte',
    },
  ],
};
