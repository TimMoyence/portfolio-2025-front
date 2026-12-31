import { REALISATIONS } from '../../../../features/projets/realisations.data';
import type {
  PodiumEnScene,
  PointDeVue,
  ProjetEnScene,
  Sources,
  TextesDeLaScene,
} from './scene/contrat-de-la-scene';
import { creerLaScene } from './scene/scene';

const RACINE = '/assets/images/projects';
const LARGEUR_D_APERCU = 480;
const LARGEUR_EN_GRAND = 1600;
const AMBIANCES_DES_FICHES = 5;

const ecran = (dossier: string, grande = LARGEUR_EN_GRAND): Sources => [
  `${RACINE}/${dossier}/${LARGEUR_D_APERCU}.webp`,
  `${RACINE}/${dossier}/${grande}.webp`,
];

const telephone = (dossier: string): Sources => [
  `${RACINE}/${dossier}/360.webp`,
  `${RACINE}/${dossier}/800.webp`,
];

const PROJETS_EN_SCENE: readonly ProjetEnScene[] = [
  {
    cle: 'atlanticbike',
    cote: 1,
    ecran: ecran('sites/atlanticbike-en-ligne'),
    telephone: telephone('sites/atlanticbike-vues/reserver'),
  },
  {
    cle: 'maria-naumenko',
    cote: -1,
    ecran: ecran('sites/maria-naumenko-en-ligne'),
    telephone: telephone('sites/maria-naumenko-vues/anglais'),
  },
  {
    cle: 'gestion-de-chais',
    cote: 1,
    ecran: ecran('sur-mesure/gestion-de-chais-assemblage', 1000),
  },
  {
    cle: 'musaium',
    cote: -1,
    trio: ['accueil', 'photographier', 'musees'].map((vue) =>
      telephone(`apps/musaium-vues/${vue}`),
    ),
  },
];

const EN_QUATRE_TIERS = new Set([
  'morning-brief',
  'schema-atlas',
  'slide-shot',
  'outillage-claude',
  'fourmizzz-suite',
]);

const TEXTES: TextesDeLaScene = {
  titre: {
    large:
      $localize`:Titre écrit sur l'eau en écran large, une barre entre deux lignes@@lieuTitreLarge:Le reflet exact|de votre métier.`.split(
        '|',
      ),
    etroit:
      $localize`:Titre écrit sur l'eau au téléphone, une barre entre deux lignes@@lieuTitreEtroit:Le reflet|exact de|votre métier.`.split(
        '|',
      ),
  },
  nom: $localize`:Nom d'exemple écrit sur l'eau@@lieuNomDExemple:Votre nom`,
  duel: [
    {
      rang: $localize`:Première des deux consignes comparées@@lieuConsigneUne:La première`,
      consigne: $localize`:@@lieuConsigneUneTexte:«\u00a0Mets de côté les factures qui te paraissent anormales.\u00a0»`,
    },
    {
      rang: $localize`:Seconde des deux consignes comparées@@lieuConsigneDeux:La seconde`,
      consigne: $localize`:@@lieuConsigneDeuxTexte:«\u00a0Mets de côté une facture de plus de 500\u00a0euros ou sans numéro de commande.\u00a0»`,
    },
  ],
};

const podiumDe = (lieu: string): PodiumEnScene | null => {
  if (PROJETS_EN_SCENE.some(({ cle }) => cle === lieu)) return null;
  const realisation = REALISATIONS.find(({ slug }) => slug === lieu);
  if (!realisation) return null;
  const { image } = realisation;
  return {
    cle: lieu,
    sources: [`${image.slice(0, image.lastIndexOf('/'))}/${LARGEUR_D_APERCU}.webp`, image],
    ratio: EN_QUATRE_TIERS.has(lieu) ? 4 / 3 : 1.6,
  };
};

const pointDeVueDe = (lieu: string): PointDeVue => {
  if (lieu === 'accueil') {
    return { chapitre: 0, passage: 0, lecture: Math.min(1, scrollY / innerHeight) };
  }
  const rang = REALISATIONS.findIndex(({ slug }) => slug === lieu);
  return { page: lieu, lueur: Math.max(0, rang) % AMBIANCES_DES_FICHES };
};

const policesDeLaScene = (): Promise<unknown> =>
  Promise.race([
    Promise.all([
      document.fonts.load('200px "Instrument Serif"', TEXTES.titre.large.join('')),
      document.fonts.load('500 44px "Hanken Grotesk"', TEXTES.duel[0].rang),
    ]),
    new Promise((passer) => setTimeout(passer, 1800)),
  ]);

export interface LieuOuvert {
  readonly allerA: (lieu: string | null) => void;
  readonly arreter: () => void;
}

export async function ouvrirLeLieu(
  toile: HTMLCanvasElement,
  calme: boolean,
  depart: string,
): Promise<LieuOuvert> {
  let affiche: string | null = depart;
  let dernier = depart;
  await policesDeLaScene();
  const scene = await creerLaScene({
    toile,
    projets: PROJETS_EN_SCENE,
    textes: TEXTES,
    calme,
    pointDeVue: () => pointDeVueDe(dernier),
    masquee: () => affiche === null || scrollY >= innerHeight,
  });
  const reveiller = (): void => scene.reveiller();
  addEventListener('scroll', reveiller, { passive: true });

  const allerA = (lieu: string | null): void => {
    affiche = lieu;
    if (lieu === null) return;
    dernier = lieu;
    const podium = podiumDe(lieu);
    if (podium) scene.dresserLePodium(podium);
    scene.reveiller();
  };
  allerA(depart);
  return {
    allerA,
    arreter: () => {
      removeEventListener('scroll', reveiller);
      scene.arreter();
    },
  };
}
