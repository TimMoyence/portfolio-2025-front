import { estUnePage, type NomDeVue, type PointDeVue, type VueDuRecit } from './contrat-de-la-scene';
import {
  PROFONDEUR_DU_DUEL,
  PROFONDEUR_DU_NOM,
  PROFONDEUR_DU_PODIUM,
  type ProjetDresse,
  type Stations,
} from './stations';

export const HAUTEUR_DES_YEUX = 1.42;
const BAS_DU_TITRE = { auLoin: 0.554, parMetre: 2, air: 0.012 };

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tour: number;
  readonly lueur: number;
}

export interface Cadre {
  readonly etroit: boolean;
  readonly tangente: number;
  readonly proportion: number;
  readonly introduction: number;
}

type Etape = Pick<Pose, 'x' | 'z'>;

const VUES: Readonly<Record<NomDeVue, Omit<Pose, 'lueur'>>> = {
  travaux: { x: -4, y: 2, z: -28, tour: -0.5 },
  creer: { x: 3, y: 1.6, z: -62, tour: -0.62 },
  apprendre: { x: -5, y: 1.7, z: -128, tour: 0.12 },
  journal: { x: -2, y: 1.5, z: -84, tour: 0.3 },
  tim: { x: 5, y: 1.55, z: 8, tour: -0.42 },
  contact: { x: -3, y: 1.6, z: -146, tour: -0.3 },
  diagnostic: { x: 2, y: 1.8, z: -104, tour: -0.45 },
};

export const plongeeDe = ({ etroit }: Cadre): number => (etroit ? -0.035 : 0.035);

const LEVEE_AU_TELEPHONE = 0.15;

export const leveeDeLImage = (vue: PointDeVue, { etroit }: Cadre): number =>
  etroit && estUnePage(vue) && !(vue.page in VUES) ? LEVEE_AU_TELEPHONE : 0;

export const lisse = (part: number): number => {
  const p = Math.min(1, Math.max(0, part));
  return p * p * p * (p * (p * 6 - 15) + 10);
};

const ELAN = 0.45;

const enMarche = (part: number): number => ELAN * part + (1 - ELAN) * lisse(part);

const recul = (largeur: number, { tangente, proportion }: Cadre): number =>
  largeur / (tangente * proportion);

const etapeDuProjet = (projet: ProjetDresse, cadre: Cadre): Etape => {
  if (!cadre.etroit) return { x: 0, z: projet.z + Math.max(recul(6.9, cadre), 9.6) };
  if (projet.trio) return { x: projet.x, z: projet.z + recul(2.6, cadre) + 0.4 };
  return projet.telephone
    ? { x: projet.telephone.plan.position.x, z: projet.z + recul(1.55, cadre) + 1.5 }
    : { x: projet.x, z: projet.z + recul(3, cadre) };
};

const reculDuTitre = ({ introduction }: Cadre): number =>
  BAS_DU_TITRE.parMetre / Math.max(0.05, 1 - introduction - BAS_DU_TITRE.air - BAS_DU_TITRE.auLoin);

export const etapesDuRecit = (stations: Stations, cadre: Cadre): readonly Etape[] => {
  const reculer = (etroit: number, large: number, minimum: number): number =>
    cadre.etroit ? recul(etroit, cadre) : Math.max(recul(large, cadre), minimum);
  return [
    { x: 0, z: reculer(5.5, 7.9, Math.max(12.5, reculDuTitre(cadre))) },
    ...stations.projets.map((projet) => etapeDuProjet(projet, cadre)),
    { x: 0, z: PROFONDEUR_DU_DUEL + reculer(2.8, 6.1, 8.8) + (cadre.etroit ? 0.5 : 0) },
    { x: 0, z: PROFONDEUR_DU_NOM + reculer(5.4, 9.4, 15) },
  ];
};

const poseDuProjet = (projet: ProjetDresse, cadre: Cadre, lueur: number): Pose => {
  const { etroit } = cadre;
  const reculer = (largeur: number): number =>
    Math.max(recul(largeur, cadre), 2.7 / cadre.tangente);
  const commun = { y: HAUTEUR_DES_YEUX, tour: 0, lueur };
  if (projet.trio) {
    return {
      ...commun,
      x: projet.x - (etroit ? 0 : 2),
      z: projet.z + reculer(etroit ? 3.3 : 4.9) + 0.5,
    };
  }
  return {
    ...commun,
    x: projet.x - (etroit ? 0 : 2),
    z: projet.z + reculer(etroit ? 3 : 4.3) + 1,
  };
};

const xDuRecit = (depart: Etape, arrivee: Etape, part: number, passage: number): number => {
  if (passage < 0.0001) return depart.x;
  if (part < 0.5) return depart.x * (1 - lisse(Math.min(1, part * 4)));
  return arrivee.x * lisse(Math.max(0, part * 2.2 - 1.2));
};

const poseDuRecit = (
  { chapitre, passage, lecture }: VueDuRecit,
  etapes: readonly Etape[],
  { etroit }: Cadre,
  calme: boolean,
): Pose => {
  const depart = etapes[chapitre];
  const arrivee = etapes[Math.min(chapitre + 1, etapes.length - 1)];
  const saut = passage > 0.5 ? 1 : 0;
  const part = calme ? saut : enMarche(passage);
  const z = depart.z - lecture * (etroit ? 0.75 : 0.95);
  const cloche = Math.sin(part * Math.PI);
  return {
    x: etroit ? xDuRecit(depart, arrivee, part, passage) : 0,
    y: HAUTEUR_DES_YEUX + cloche * (etroit ? 0.15 : 0.5),
    z: z + (arrivee.z - z) * part,
    tour: cloche * -0.07,
    lueur: chapitre + part,
  };
};

export const poseDe = (
  vue: PointDeVue,
  stations: Stations,
  etapes: readonly Etape[],
  cadre: Cadre,
  calme: boolean,
): Pose => {
  if (!estUnePage(vue)) return poseDuRecit(vue, etapes, cadre, calme);
  const projet = stations.projets.find(({ cle }) => cle === vue.page);
  if (projet) return poseDuProjet(projet, cadre, vue.lueur);
  if (stations.aUnPodium(vue.page) || !(vue.page in VUES)) {
    return {
      x: cadre.etroit ? 0 : -2.1,
      y: HAUTEUR_DES_YEUX,
      z:
        PROFONDEUR_DU_PODIUM +
        Math.max(recul(cadre.etroit ? 3.1 : 4.9, cadre), 2.7 / cadre.tangente),
      tour: 0,
      lueur: vue.lueur,
    };
  }
  const pose = VUES[vue.page as NomDeVue];
  return { ...pose, lueur: vue.lueur, tour: pose.tour * (cadre.etroit ? 0.8 : 1) };
};
