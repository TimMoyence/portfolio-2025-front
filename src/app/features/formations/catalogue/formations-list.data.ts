import { cheminDuCoursEnSeance, dureeDuCoursEnSeance } from '../../../core/config/cours-en-seance';
import {
  cheminDeLaFormation,
  dureeDeLaFormation,
  type SlugDeFormation,
} from '../../../core/config/formations-en-ligne';
import { TITRES } from '../en-ligne/contenus/titres';
import { NIVEAUX, PUBLICS } from '../en-ligne/publics';

interface FormationMeta {
  key: string;
  value: string;
}

export interface FormationCard {
  link: string;
  badge: string;
  title: string;
  description: string;
  meta: readonly FormationMeta[];
  price: string;
  cta: string;
  variant: 'default' | 'live';
  parcours: Parcours;
}

export type Parcours =
  'grand-public' | 'decideurs' | 'developpeurs' | 'bts-cg-1' | 'bts-cg-2' | 'bachelor-3';

export interface DefinitionDuParcours {
  readonly id: Parcours;
  readonly titre: string;
}

export const PARCOURS: readonly DefinitionDuParcours[] = [
  { id: 'grand-public', titre: PUBLICS['grand-public'] },
  { id: 'decideurs', titre: PUBLICS.decideurs },
  { id: 'developpeurs', titre: PUBLICS.developpeurs },
  { id: 'bts-cg-1', titre: $localize`:@@formations.parcours.bts-cg-1:BTS CG 1re année` },
  { id: 'bts-cg-2', titre: $localize`:@@formations.parcours.bts-cg-2:BTS CG 2e année` },
  { id: 'bachelor-3', titre: $localize`:@@formations.parcours.bachelor-3:Bachelor 3` },
];

const PARCOURS_DU_PREFIXE = new Map<string, Parcours>([
  ['b1', 'bts-cg-1'],
  ['b2', 'bts-cg-2'],
  ['b3', 'bachelor-3'],
]);

export function parcoursDuCours(slug: string): Parcours {
  const parcours = PARCOURS_DU_PREFIXE.get(slug.slice(0, 2));
  if (parcours === undefined) {
    throw new Error(`${slug} : parcours inconnu`);
  }
  return parcours;
}

interface FormationGratuite extends Omit<FormationCard, 'meta' | 'price' | 'cta'> {
  duree: string;
  format: string;
}

function formationGratuite({ duree, format, ...carte }: FormationGratuite): FormationCard {
  return {
    ...carte,
    meta: [
      { key: $localize`:@@formations-list.meta.duration:Durée`, value: duree },
      { key: $localize`:@@formations-list.meta.format:Format`, value: format },
    ],
    price: $localize`:@@formations-list.price.free:Gratuit`,
    cta: $localize`:@@formations-list.cta.view:Consulter`,
  };
}

type CarteDeCoursEnSeance = Pick<FormationGratuite, 'title' | 'description'> & {
  readonly slug: string;
};

const BADGE_BTS = $localize`:@@formations-list.b2.badge:BTS CG · Cours interactif`;
const BADGE_BACHELOR = $localize`:@@formations-list.b3.badge:Bachelor 3 · Cours interactif`;

function coursEnSeance({ slug, ...carte }: CarteDeCoursEnSeance): FormationCard {
  const parcours = parcoursDuCours(slug);
  return formationGratuite({
    ...carte,
    link: `/${cheminDuCoursEnSeance(slug)}`,
    duree: dureeDuCoursEnSeance(slug),
    badge: parcours === 'bachelor-3' ? BADGE_BACHELOR : BADGE_BTS,
    format: $localize`:@@formations-list.b2.format:Slides + séance accompagnée`,
    variant: 'live',
    parcours,
  });
}

const FORMAT_A_LIRE = $localize`:@@formations-list.en-ligne.format:À lire + atelier corrigé`;
const FORMAT_A_PARIER = $localize`:@@formations-list.paris.format:Paris + atelier corrigé`;

type CarteDeFormationEnLigne = Pick<FormationCard, 'badge' | 'description' | 'parcours'> & {
  readonly slug: SlugDeFormation;
};

function formationEnLigne({ slug, ...carte }: CarteDeFormationEnLigne): FormationCard {
  return formationGratuite({
    ...carte,
    link: cheminDeLaFormation(slug),
    title: TITRES[slug],
    duree: dureeDeLaFormation(slug),
    format: NIVEAUX.some((niveau) => niveau.slug === slug) ? FORMAT_A_PARIER : FORMAT_A_LIRE,
    variant: 'default',
  });
}

export const FORMATIONS: readonly FormationCard[] = [
  formationEnLigne({
    slug: 'prompt-grand-public',
    badge: $localize`:@@formations-list.gp.badge:Écrire à une IA`,
    description: $localize`:@@formations-list.gp.description:Jouer l’expert, promettre un pourboire, dire « réfléchis bien » : pariez sur six habitudes, découvrez ce que des études ont mesuré, puis réécrivez une demande.`,
    parcours: 'grand-public',
  }),
  formationEnLigne({
    slug: 'automatiser-avec-ia',
    badge: $localize`:@@formations-list.automatiser.badge:IA au quotidien`,
    description: $localize`:@@formations-list.automatiser.description:Une IA trie vos messages en quelques secondes, et se trompe parfois avec aplomb. Écrivez les règles qui lui laissent le travail et vous gardent la décision.`,
    parcours: 'grand-public',
  }),
  formationEnLigne({
    slug: 'prompt-decideurs',
    badge: $localize`:@@formations-list.dec.badge:IA en équipe`,
    description: $localize`:@@formations-list.dec.description:Un guide de bonnes pratiques circule dans votre équipe ? Pariez sur six conseils courants, comparez-les aux études, puis réécrivez une demande qui compare trois devis.`,
    parcours: 'decideurs',
  }),
  formationEnLigne({
    slug: 'audit-seo-diy',
    badge: $localize`:@@formations-list.trouve.badge:Référencement (SEO)`,
    description: $localize`:@@formations-list.trouve.description:Mes propres pages ont été montrées 2\u00a0930 fois sur Google, et choisies 3 fois. Apprenez à lire vos chiffres, puis à écrire un titre qui donne envie de cliquer.`,
    parcours: 'decideurs',
  }),
  formationEnLigne({
    slug: 'prompt-developpeurs',
    badge: $localize`:@@formations-list.dev.badge:Agents de code`,
    description: $localize`:@@formations-list.dev.description:« Fini quand les tests passent », un AGENTS.md soigné, plusieurs approches : pariez sur cinq conseils, puis réécrivez la demande faite à un agent de code.`,
    parcours: 'developpeurs',
  }),
  formationEnLigne({
    slug: 'prouver-son-code-avec-une-ia',
    badge: $localize`:@@formations-list.prouver.badge:Développement avec l’IA`,
    description: $localize`:@@formations-list.prouver.description:Une IA annonce volontiers que son code marche. Demandez-lui la preuve, sur un bug réel : un calcul d’horaires qui oubliait la pause de midi.`,
    parcours: 'developpeurs',
  }),
  coursEnSeance({
    slug: 'b1-01-proportions-pourcentages',
    title: $localize`:@@formations-list.b1-01.title:B1-01 — Proportions et pourcentages`,
    description: $localize`:@@formations-list.b1-01.description:Calculer une part et dire de quel tout elle parle, multiplier deux parts, calculer un taux global, distinguer points et pourcentages, taux de marge et taux de marque, puis répartir un effectif au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b1-02-evolutions-coefficients-indices',
    title: $localize`:@@formations-list.b1-02.title:B1-02 — Évolutions : taux, coefficients, indices`,
    description: $localize`:@@formations-list.b1-02.description:Passer d’un taux à un coefficient, du HT au TTC, enchaîner des évolutions, revenir au départ, lire un indice et calculer un taux moyen, puis traiter au tableur un tableau de sujet de BTS. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b1-03-tcd-serie-une-variable',
    title: $localize`:@@formations-list.b1-03.title:B1-03 — Traiter un fichier : TCD et série à une variable`,
    description: $localize`:@@formations-list.b1-03.description:Regrouper un fichier de ventes par un tableau croisé dynamique dans Excel, calculer le taux de marge par un champ calculé, résumer une série par la médiane, les quartiles et l’écart type, puis comparer deux séries par leurs boîtes à moustaches. Chaque notion s’explique d’abord par une image du quotidien. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b1-04-series-deux-variables',
    title: $localize`:@@formations-list.b1-04.title:B1-04 — Séries à deux variables : ajuster et prévoir`,
    description: $localize`:@@formations-list.b1-04.description:Relier la publicité et les ventes d’un site par un nuage de points, tracer la droite des moindres carrés, lire le coefficient de corrélation sans confondre liaison et causalité, puis prévoir et trouver quand un seuil est atteint, au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b1-05-logique-conditions',
    title: $localize`:@@formations-list.b1-05.title:B1-05 — Logique : conditions et contrôles`,
    description: $localize`:@@formations-list.b1-05.description:Écrire les règles commerciales d’une entreprise avec et, ou, non, si… alors, les nier par les lois de Morgan, dire « pour tout » ou « il existe » et trouver le contre-exemple qui suffit, puis contrôler une règle au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-01-traitement-information-chiffree',
    title: $localize`:@@formations-list.b2.title:B2-01 — Lire et contrôler l’information chiffrée`,
    description: $localize`:@@formations-list.b2.description:Lire, contrôler et expliquer une information chiffrée : proportions, pourcentages, évolutions. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-02-series-statistiques',
    title: $localize`:@@formations-list.b2-02.title:B2-02 — Séries statistiques : résumer, relier, prévoir`,
    description: $localize`:@@formations-list.b2-02.description:Résumer une série, relier deux variables par un nuage de points et un ajustement affine, puis prévoir au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-03-logique',
    title: $localize`:@@formations-list.b2-03.title:B2-03 — Logique : écrire et contrôler une règle`,
    description: $localize`:@@formations-list.b2-03.description:Traduire une règle de gestion avec et, ou, non, si… alors, la nier avec les lois de Morgan, dire « tous » ou « au moins un », puis la contrôler au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-04-suites',
    title: $localize`:@@formations-list.b2-04.title:B2-04 — Suites : modéliser une évolution régulière`,
    description: $localize`:@@formations-list.b2-04.description:Modéliser une évolution par une suite arithmétique ou géométrique, comparer deux hypothèses de croissance, trouver le rang où un seuil est franchi et cumuler des termes au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-05-mathematiques-financieres',
    title: $localize`:@@formations-list.b2-05.title:B2-05 — Mathématiques financières : placer, emprunter`,
    description: $localize`:@@formations-list.b2-05.description:Calculer une valeur acquise et une valeur actuelle, chiffrer une suite de versements, construire le tableau d’amortissement d’un emprunt et son coût, avec VPM au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-06-exponentielle-logarithme',
    title: $localize`:@@formations-list.b2-06.title:B2-06 — Exponentielle et logarithme : croître, viser, ajuster`,
    description: $localize`:@@formations-list.b2-06.description:Calculer avec un modèle exponentiel et son taux, trouver un seuil avec le logarithme népérien, ajuster une série par z = ln y et prévoir avec EXP et LN au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-07-derivee-optimisation',
    title: $localize`:@@formations-list.b2-07.title:B2-07 — Dérivée et optimisation : la pente, le sens, le sommet`,
    description: $localize`:@@formations-list.b2-07.description:Revoir d’abord l’exponentielle, le logarithme et la boucle « Tant que » par des images du quotidien, puis dériver un polynôme et a e^(kx), étudier le signe de la dérivée, dresser un tableau de variation et trouver un prix optimal, même sous contrainte. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-08-derivees-composees-fonctions-economiques',
    title: $localize`:@@formations-list.b2-08.title:B2-08 — Dérivées composées et fonctions économiques`,
    description: $localize`:@@formations-list.b2-08.description:Dériver un produit, un quotient, e^u et ln u, lire le coût total, le coût moyen et le coût marginal, trouver le prix d’équilibre entre l’offre et la demande, puis dire combien de solutions a f(x) = k et les approcher au tableur. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b2-09-probabilites-conditionnelles',
    title: $localize`:@@formations-list.b2-09.title:B2-09 — Probabilités conditionnelles`,
    description: $localize`:@@formations-list.b2-09.description:Lire une probabilité conditionnelle dans un arbre pondéré et dans un tableau croisé, calculer une probabilité totale par tous les chemins, remonter l’arbre pour trouver P_B(A), puis justifier que deux événements sont indépendants. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b3-01-donnee-brute-decision',
    title: $localize`:@@formations-list.b3-01.title:B3-01 — Expert Data : de la donnée brute à la décision`,
    description: $localize`:@@formations-list.b3-01.description:Nettoyer un export de ventes dans Excel, le croiser avec ses référentiels, le résumer par un tableau croisé dynamique, puis bâtir un tableau de bord et une recommandation pour un comité de direction. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b3-02-formules-et-ia-analyste',
    title: $localize`:@@formations-list.b3-02.title:B3-02 — Toutes les formules, puis l’IA analyste`,
    description: $localize`:@@formations-list.b3-02.description:Toutes les formules Excel du manager, une page chacune : syntaxe, piège, exemple chiffré, et ce que chaque élément de l’infographie devient dans Excel ; puis nettoyer, relier, compter les jours ouvrés, croiser par un TCD et bâtir un tableau de bord, pas à pas. Enfin, confier l’analyse à une IA, la guider par son cahier de règles et vérifier ses chiffres. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b3-03-traitement-de-texte',
    title: $localize`:@@formations-list.b3-03.title:B3-03 — Traitement de texte : mettre en forme et mettre en page`,
    description: $localize`:@@formations-list.b3-03.description:Importer une note brute dans Word, la nettoyer marques ¶ affichées, poser les styles et le thème, régler paragraphes, listes, en-tête, pied, sections et numéros de page, puis l’enregistrer en PDF ; enfin confier la rédaction à une IA et relire avant de mettre en page. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
  coursEnSeance({
    slug: 'b3-04-publipostage',
    title: $localize`:@@formations-list.b3-04.title:B3-04 — Publipostage et e-mailing`,
    description: $localize`:@@formations-list.b3-04.description:Lier une liste de contacts du tableur à une lettre type, insérer les champs de fusion, filtrer les destinataires, écrire une règle Si…Alors…Sinon, fusionner en documents et en PDF, puis envoyer par e-mailing ou en PDF joint ; enfin faire écrire la lettre type par une IA. À suivre en séance accompagnée, avec le code donné par votre formateur.`,
  }),
];
