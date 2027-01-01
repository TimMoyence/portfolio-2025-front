import {
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  type Scene,
  type ShaderMaterial,
  type Texture,
  TextureLoader,
  type WebGLRenderer,
} from 'three';
import {
  type PodiumEnScene,
  type ProjetEnScene,
  RONDE,
  type Sources,
  type TextesDeLaScene,
} from './contrat-de-la-scene';
import { ecranMat, feuilleMat, motMat, texteEnTexture } from './matieres';

export const PAS = 23;
export const APPRENDRE = 5;
const FIN = 6;
export const PROFONDEUR_DU_PODIUM = -PAS * 8.4;
export const PROFONDEUR_DU_DUEL = -PAS * APPRENDRE;
export const PROFONDEUR_DU_NOM = -PAS * FIN - 14;

export const HAUTEUR_D_ECRAN = 3.5;
const BORD = 0.045;
const POLICE = '"Instrument Serif","Times New Roman",serif';

export type Repere = number | string;

export interface Station {
  readonly plan: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly largeur: number;
  readonly hauteur: number;
  readonly repere: Repere;
  readonly retard: number;
  readonly fond: number;
  readonly sources: Sources | null;
  readonly depoche: boolean;
  qualite: 0 | 1 | 2;
  affichee: 0 | 1 | 2;
  levee: number;
  coulee: boolean;
}

export interface ProjetDresse {
  readonly cle: string;
  readonly rang: number;
  readonly cote: 1 | -1;
  readonly x: number;
  readonly z: number;
  readonly trio: boolean;
  readonly telephone: Station | null;
}

interface PieceADresser {
  readonly matiere: ShaderMaterial;
  readonly largeur: number;
  readonly hauteur: number;
  readonly x?: number;
  readonly z: number;
  readonly tour?: number;
  readonly repere: Repere;
  readonly retard?: number;
  readonly fond?: number;
  readonly sources?: Sources;
  readonly depoche?: boolean;
}

const hauteurDuPodium = (ratio: number): number => {
  if (ratio < 1) return 3.7;
  return ratio < 1.5 ? 3.5 : HAUTEUR_D_ECRAN;
};

const couperEnLignes = (
  pinceau: CanvasRenderingContext2D,
  texte: string,
  largeur: number,
): string[] => {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(' ')) {
    const essai = `${ligne} ${mot}`.trim();
    if (ligne && pinceau.measureText(essai).width > largeur) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  return [...lignes, ligne];
};

const feuilleEcrite = (rang: string, consigne: string): Texture =>
  texteEnTexture(
    (pinceau, toile) => {
      pinceau.fillStyle = '#1a2230';
      pinceau.font = `112px ${POLICE}`;
      couperEnLignes(pinceau, consigne, toile.width - 190).forEach((ligne, i) =>
        pinceau.fillText(ligne, 95, 300 + i * 122),
      );
      pinceau.font = '500 44px "Hanken Grotesk",sans-serif';
      pinceau.fillText(rang, 98, 130);
    },
    1024,
    1331,
  );

export class Stations {
  readonly toutes: Station[] = [];
  readonly projets: readonly ProjetDresse[];
  readonly feuilles: readonly Station[];
  private readonly images = new TextureLoader();
  private readonly podiums = new Set<string>();

  constructor(
    private readonly scene: Scene,
    private readonly rendu: WebGLRenderer,
    projets: readonly ProjetEnScene[],
    duel: TextesDeLaScene['duel'],
  ) {
    this.projets = projets.map((projet, i) => this.dresserUnProjet(projet, i + 1));
    this.feuilles = duel.map(({ rang, consigne }, i) =>
      this.dresser({
        matiere: feuilleMat(feuilleEcrite(rang, consigne), 2.5, 3.25),
        largeur: 2.5,
        hauteur: 3.25,
        z: PROFONDEUR_DU_DUEL + i * 0.5,
        tour: i ? -0.12 : 0.06,
        repere: APPRENDRE,
        retard: i * 0.15,
      }),
    );
  }

  aUnPodium(cle: string): boolean {
    return this.podiums.has(cle);
  }

  disposer(etroit: boolean): void {
    for (const { x, cote, telephone } of this.projets) {
      if (telephone) telephone.plan.position.x = x - cote * (etroit ? 1.1 : 3.1);
    }
    const abscisses = etroit ? [-1.33, 1.33] : [1.1, 3.95];
    this.feuilles.forEach(({ plan }, rang) => (plan.position.x = abscisses[rang]));
  }

  dresserLePodium({ cle, sources, ratio }: PodiumEnScene): void {
    if (this.podiums.has(cle)) return;
    this.podiums.add(cle);
    const hauteur = hauteurDuPodium(ratio);
    this.dresserUnEcran(cle, sources, hauteur * ratio, hauteur, { z: PROFONDEUR_DU_PODIUM });
  }

  dresserPourLaRonde({ sources, ratio }: PodiumEnScene, pose: { x: number; z: number }): Station {
    return this.dresserUnEcran(RONDE, sources, HAUTEUR_D_ECRAN * ratio, HAUTEUR_D_ECRAN, pose);
  }

  ecrire(repere: string, lignes: readonly string[], largeur: number, z: number): void {
    let ratio = 1;
    let marge = 0;
    const carte = texteEnTexture(
      (pinceau, toile) => {
        pinceau.font = `200px ${POLICE}`;
        const plusLongue = Math.max(...lignes.map((ligne) => pinceau.measureText(ligne).width));
        const corps = Math.min((200 * 1960) / plusLongue, 520);
        const interligne = corps * 0.86;
        toile.height = Math.ceil(interligne * lignes.length + corps * 0.34);
        ratio = toile.height / toile.width;
        marge = (corps * 0.3) / toile.width;
        pinceau.font = `${corps}px ${POLICE}`;
        pinceau.fillStyle = '#fff';
        pinceau.textAlign = 'center';
        lignes.forEach((ligne, i) =>
          pinceau.fillText(ligne, toile.width / 2, interligne * (i + 1) - corps * 0.04),
        );
      },
      2048,
      64,
    );
    const levee = this.retirer(repere);
    const mot = this.dresser({
      matiere: motMat(carte),
      largeur,
      hauteur: largeur * ratio,
      z,
      repere,
      fond: -largeur * marge,
    });
    mot.levee = levee;
  }

  charger(station: Station, qualite: 1 | 2): void {
    if (!station.sources || station.qualite >= qualite) return;
    station.qualite = qualite;
    this.images.load(station.sources[qualite - 1], (image) => {
      if (station.affichee > qualite) return;
      station.affichee = qualite;
      image.anisotropy = this.rendu.capabilities.getMaxAnisotropy();
      image.generateMipmaps = true;
      image.minFilter = LinearMipmapLinearFilter;
      this.rendu.initTexture(image);
      const { m, on } = station.plan.material.uniforms;
      (m.value as Texture | null)?.dispose();
      m.value = image;
      on.value = 1;
      this.imageArrivee();
    });
  }

  imageArrivee: () => void = () => undefined;

  private dresser(piece: PieceADresser): Station {
    const { matiere, largeur, hauteur, x = 0, z, tour = 0, repere } = piece;
    const plan = new Mesh(new PlaneGeometry(largeur, hauteur), matiere);
    plan.position.set(x, -hauteur, z);
    plan.rotation.y = tour;
    plan.visible = false;
    this.scene.add(plan);
    const station: Station = {
      plan,
      largeur,
      hauteur,
      repere,
      retard: piece.retard ?? 0,
      fond: piece.fond ?? 0.06,
      sources: piece.sources ?? null,
      depoche: piece.depoche ?? false,
      qualite: 0,
      affichee: 0,
      levee: 0,
      coulee: false,
    };
    this.toutes.push(station);
    return station;
  }

  private dresserUnEcran(
    repere: Repere,
    sources: Sources,
    largeur: number,
    hauteur: number,
    pose: Pick<PieceADresser, 'x' | 'z' | 'tour' | 'retard' | 'depoche'>,
  ): Station {
    const matiere = ecranMat(largeur, hauteur, BORD);
    return this.dresser({ matiere, largeur, hauteur, repere, sources, ...pose });
  }

  private dresserUnProjet(projet: ProjetEnScene, rang: number): ProjetDresse {
    const { cle, cote, ecran, telephone, trio } = projet;
    const z = -PAS * rang;
    const x = cote * 3.05;
    trio?.forEach((sources, j) =>
      this.dresserUnEcran(rang, sources, 1.62, 3.52, {
        x: x + (j - 1) * 1.95,
        z: z + (j === 1 ? 0.4 : 0),
        tour: (1 - j) * 0.16,
        retard: j * 0.12,
      }),
    );
    if (ecran) {
      this.dresserUnEcran(rang, ecran, 1.6 * HAUTEUR_D_ECRAN, HAUTEUR_D_ECRAN, {
        x,
        z,
        tour: -cote * 0.13,
      });
    }
    const depoche = telephone
      ? this.dresserUnEcran(rang, telephone, 1.3, 2.8, {
          x: x - cote * 3.1,
          z: z + 1.5,
          tour: cote * 0.1,
          retard: 0.2,
          depoche: true,
        })
      : null;
    return { cle, rang, cote, x, z, trio: trio !== undefined, telephone: depoche };
  }

  private retirer(repere: string): number {
    const rang = this.toutes.findIndex((station) => station.repere === repere);
    if (rang < 0) return 0;
    const [{ plan, levee }] = this.toutes.splice(rang, 1);
    this.scene.remove(plan);
    plan.geometry.dispose();
    (plan.material.uniforms['m'].value as Texture).dispose();
    plan.material.dispose();
    return levee;
  }
}
