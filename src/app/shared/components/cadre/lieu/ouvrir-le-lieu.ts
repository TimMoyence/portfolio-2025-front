import {
  apercuDe,
  type Realisation,
  REALISATIONS,
} from '../../../../features/projets/realisations.data';
import { ambianceDuLieu } from './ambiances';
import { DUEL_DE_CONSIGNES } from './duel-de-consignes';
import type { RecitEnCours } from './recit-du-lieu';
import {
  estLaRonde,
  estUnePage,
  type PodiumEnScene,
  type PointDeVue,
  type ProjetEnScene,
  type SceneDuLieu,
  type Sources,
  type TextesDeLaScene,
} from './scene/contrat-de-la-scene';
import { creerLaScene } from './scene/scene';

const RACINE = '/assets/images/projects';
const LARGEUR_D_APERCU = 480;
const LARGEUR_EN_GRAND = 1600;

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
  duel: DUEL_DE_CONSIGNES,
};

const podiumDe = (realisation: Realisation): PodiumEnScene => ({
  cle: realisation.slug,
  sources: [apercuDe(realisation), realisation.image],
  ratio: realisation.largeurDeLaCapture / realisation.hauteurDeLaCapture,
});

const RONDE_EN_SCENE: readonly PodiumEnScene[] = REALISATIONS.map((realisation) => ({
  ...podiumDe(realisation),
  sources: [apercuDe(realisation), apercuDe(realisation, 800)],
}));

const PODIUMS: ReadonlyMap<string, PodiumEnScene> = new Map(
  REALISATIONS.filter(({ slug }) => !PROJETS_EN_SCENE.some(({ cle }) => cle === slug)).map(
    (realisation) => [realisation.slug, podiumDe(realisation)],
  ),
);

const pointDeVueDe = (lieu: string, recit: RecitEnCours | null): PointDeVue => {
  const vue = recit?.vue() ?? null;
  if (lieu === 'accueil') {
    return vue && !estUnePage(vue) ? vue : { chapitre: 0, passage: 0, lecture: 0 };
  }
  if (vue && estLaRonde(vue) && vue.fiche === lieu) return vue;
  return { page: lieu, lueur: ambianceDuLieu(lieu) };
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
  readonly scene: SceneDuLieu;
  readonly allerA: (lieu: string | null) => void;
  readonly arreter: () => void;
}

export async function ouvrirLeLieu(
  toile: HTMLCanvasElement,
  calme: boolean,
  depart: string,
  recit: () => RecitEnCours | null,
): Promise<LieuOuvert> {
  let affiche: string | null = depart;
  let dernier = depart;
  await policesDeLaScene();
  const scene = await creerLaScene({
    toile,
    projets: PROJETS_EN_SCENE,
    ronde: RONDE_EN_SCENE,
    textes: TEXTES,
    calme,
    pointDeVue: () => pointDeVueDe(dernier, recit()),
    masquee: () => affiche === null || (recit()?.masque() ?? scrollY >= innerHeight),
  });
  const reveiller = (): void => scene.reveiller();
  addEventListener('scroll', reveiller, { passive: true });

  const allerA = (lieu: string | null): void => {
    affiche = lieu;
    if (lieu === null) return;
    dernier = lieu;
    const podium = PODIUMS.get(lieu);
    if (podium) scene.dresserLePodium(podium);
    scene.reveiller();
  };
  allerA(depart);
  return {
    scene,
    allerA,
    arreter: () => {
      removeEventListener('scroll', reveiller);
      scene.arreter();
    },
  };
}
