import { REALISATIONS } from '../../../../features/projets/realisations.data';

type Teintes = readonly [haut: string, milieu: string, horizon: string, lumieres: number];

export const TEINTES: readonly Teintes[] = [
  ['#071022', '#24385a', '#f2a066', 0.75],
  ['#0a2230', '#3f7180', '#ffdca6', 0.7],
  ['#120f20', '#474277', '#e9c0d0', 0.85],
  ['#0d0705', '#532a18', '#f7b45c', 1],
  ['#04110f', '#1c4d49', '#c5e6cf', 1],
  ['#142743', '#6b83a8', '#f6cdab', 0.4],
  ['#0d1c33', '#43618a', '#f3b790', 0.55],
];

const AMBIANCES_DES_FICHES = 5;

const AMBIANCES_CHOISIES: Readonly<Partial<Record<string, number>>> = {
  accueil: 0,
  tim: 0,
  travaux: 1,
  diagnostic: 2,
  creer: 3,
  journal: 4,
  apprendre: 5,
  contact: 6,
  atlanticbike: 1,
  'maria-naumenko': 2,
  'gestion-de-chais': 3,
  musaium: 4,
};

export const ambianceDuLieu = (lieu: string): number =>
  AMBIANCES_CHOISIES[lieu] ??
  Math.max(
    0,
    REALISATIONS.findIndex(({ slug }) => slug === lieu),
  ) % AMBIANCES_DES_FICHES;

export const teintesDuLieu = (lieu: string): Teintes => TEINTES[ambianceDuLieu(lieu)];
