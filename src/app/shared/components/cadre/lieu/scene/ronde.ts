import type { PodiumEnScene, VueDeLaRonde } from './contrat-de-la-scene';
import { type Cadre, HAUTEUR_DES_YEUX, type Pose, plongeeDe } from './camera';
import { HAUTEUR_D_ECRAN, type Station, type Stations } from './stations';

export interface Toile {
  readonly largeur: number;
  readonly hauteur: number;
}

const CAMERA = { x: -16, z: -143 };
const RECUL_DES_VOISINS = 2.4;
const TOUR_DES_VOISINS = 0.34;
const VOISINS_DE_CHAQUE_COTE = 2;

export class Ronde {
  private readonly ecrans: ReadonlyMap<string, Station>;

  constructor(
    private readonly stations: Stations,
    ecrans: readonly PodiumEnScene[],
  ) {
    this.ecrans = new Map(
      ecrans.map((ecran) => [ecran.cle, stations.dresserPourLaRonde(ecran, CAMERA)]),
    );
  }

  poseDe({ lueur }: VueDeLaRonde): Pose {
    return { ...CAMERA, y: HAUTEUR_DES_YEUX, tour: 0, lueur };
  }

  placer({ places }: VueDeLaRonde, cadre: Cadre, toile: Toile): number {
    const { tangente, proportion } = cadre;
    const ecartDe = (milieu: number): number => milieu - toile.largeur / 2;
    const ecarts = places.map(({ milieu }) => Math.abs(ecartDe(milieu)));
    const auMilieu = ecarts.indexOf(Math.min(...ecarts));
    const { hauteur, largeur, bas } = places[auMilieu];
    const distance = (HAUTEUR_D_ECRAN * toile.hauteur) / (2 * tangente * hauteur);

    places.forEach(({ cle, milieu }, rang) => {
      const ecran = this.ecrans.get(cle);
      if (!ecran) return;
      const loin = Math.abs(rang - auMilieu) > VOISINS_DE_CHAQUE_COTE;
      ecran.coulee = loin;
      const cote = Math.min(1, Math.max(-1, ecartDe(milieu) / largeur));
      const profondeur = distance + Math.abs(cote) * RECUL_DES_VOISINS;
      ecran.plan.position.x =
        CAMERA.x + ((2 * milieu) / toile.largeur - 1) * tangente * proportion * profondeur;
      ecran.plan.position.z = CAMERA.z - profondeur;
      ecran.plan.rotation.y = -cote * TOUR_DES_VOISINS;
      if (!loin) this.stations.charger(ecran, rang === auMilieu ? 2 : 1);
    });

    const pied = Math.atan2(this.piedDesEcrans - HAUTEUR_DES_YEUX, distance) - plongeeDe(cadre);
    return (1 - Math.tan(pied) / tangente) / 2 - bas / toile.hauteur;
  }

  private get piedDesEcrans(): number {
    const [premier] = this.ecrans.values();
    return premier.fond;
  }
}
