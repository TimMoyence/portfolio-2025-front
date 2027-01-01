import {
  type Camera,
  type Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  type Scene,
  type ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { Pose } from './camera';
import { estLaRonde, estUnePage, type PointDeVue } from './contrat-de-la-scene';
import { AMBIANCES, brumeMat, cielMat, eauMat, texteEnTexture, u, villeMat } from './matieres';
import { QUAI } from './ville/quai';

const GOUTTES = 14;
const NUIT_TOMBEE = [0.7, 0.55, 0.32] as const;
const LARGEUR_DU_TRACE = 1200;
const TOITS = [
  'M0 90V84Q30 78 62 82V76h18v-5l9-6 9 6v5h26v-8h22l5-6h20l5 6v8h24v-6h16V48l3-3 6-42 6 42 3 3v24h20v-5l12-7 12 7v7h30v-9h26v5h16V50h5V38l5-20 5 20v12h12V38l5-20 5 20v12h5l22 8v10h14V36h2l5-14 5 14h2v32h18v-7h24l6-6h18l6 6v7h30v6h22v6h14V78H776v6h20v-8h30v-6h22v8h26v6h40V90zM590 90v-4a8 8 0 0 1 16 0v4zM610 90v-4a8 8 0 0 1 16 0v4zM630 90v-4a8 8 0 0 1 16 0v4zM650 90v-4a8 8 0 0 1 16 0v4zM670 90v-4a8 8 0 0 1 16 0v4zM690 90v-4a8 8 0 0 1 16 0v4zM710 90v-4a8 8 0 0 1 16 0v4zM730 90v-4a8 8 0 0 1 16 0v4zM750 90v-4a8 8 0 0 1 16 0v4z',
  'M928 90C926 76 936 70 946 66C957 61 958 53 954 42C949 28 956 12 973 10C980 10 981 15 977 21C970 31 972 45 981 57C989 67 994 77 992 90zM1020 90v-3h180v3zM1030 74h150v2.5h-150zM1046 90l1.5-62h3l1.5 62zM1080 90l1.5-62h3l1.5 62zM1114 90l1.5-62h3l1.5 62zM1148 90l1.5-62h3l1.5 62z',
];

const silhouetteDeBordeaux = (): ShaderMaterial =>
  villeMat(
    texteEnTexture(
      (pinceau, toile) => {
        const echelle = toile.width / LARGEUR_DU_TRACE;
        pinceau.scale(echelle, echelle);
        for (const trace of TOITS) pinceau.fill(new Path2D(trace), 'evenodd');
      },
      4096,
      308,
    ),
  );

export class Decor {
  private readonly ciel = new Mesh(new SphereGeometry(400, 40, 28), cielMat());
  private readonly ville = new Mesh(new PlaneGeometry(165, 12.4), silhouetteDeBordeaux());
  private readonly brumes: readonly Mesh<PlaneGeometry, ShaderMaterial>[];
  private readonly gouttes = Array.from({ length: GOUTTES }, () => new Vector3(0, 0, -99));
  private readonly reflet = new WebGLRenderTarget(4, 4, {
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
  });
  private readonly taille = new Vector2();
  private readonly eau = new Mesh(
    new PlaneGeometry(800, 800),
    eauMat(this.reflet.texture, this.taille, this.gouttes, QUAI),
  );
  private prochaineGoutte = 0;

  constructor(
    private readonly scene: Scene,
    private readonly rendu: WebGLRenderer,
    petit: boolean,
  ) {
    this.ciel.renderOrder = -9;
    this.ville.renderOrder = -8;
    this.eau.rotation.x = -Math.PI / 2;
    this.brumes = Array.from({ length: petit ? 3 : 6 }, (_, rang) => {
      const nappe = new Mesh(new PlaneGeometry(46, 3.4), brumeMat(rang * 1.7));
      nappe.renderOrder = 20 - rang;
      return nappe;
    });
    scene.add(this.ciel, this.ville, this.eau, ...this.brumes);
  }

  mesurer(): void {
    this.rendu.getDrawingBufferSize(this.taille);
    this.reflet.setSize(Math.round(this.taille.x * 0.5), Math.round(this.taille.y * 0.5));
  }

  goutte(x: number, z: number): void {
    if (x >= QUAI) return;
    this.prochaineGoutte = (this.prochaineGoutte + 1) % GOUTTES;
    this.gouttes[this.prochaineGoutte].set(x, z, u.t.value);
  }

  suivre(pose: Pose, camera: Camera, etroit: boolean, vue: PointDeVue): void {
    const nuit = estLaRonde(vue);
    const lueur = Math.min(AMBIANCES.length - 1, Math.max(0, pose.lueur));
    const rang = Math.min(AMBIANCES.length - 2, Math.floor(lueur));
    const part = lueur - rang;
    const [avant, apres] = [AMBIANCES[rang], AMBIANCES[rang + 1]];
    const fondre = (cible: Color, couche: 0 | 1 | 2): void => {
      cible.copy(avant[couche]).lerp(apres[couche], part);
      if (nuit) cible.multiplyScalar(NUIT_TOMBEE[couche]);
    };
    fondre(u.haut.value, 0);
    fondre(u.mil.value, 1);
    fondre(u.hor.value, 2);
    u.allume.value = nuit ? 1 : avant[3] + (apres[3] - avant[3]) * part;

    this.ciel.position.set(camera.position.x, 0, pose.z);
    this.ville.position.set(
      camera.position.x * 0.9 - (etroit ? 6 : 31),
      6.15,
      pose.z - (etroit ? 118 : 135),
    );
    this.eau.position.set(pose.x, 0, pose.z);
    const voile = estUnePage(vue) ? 0.16 : 0.12 + 0.75 * Math.sin(part * Math.PI);
    this.brumes.forEach((nappe, i) => {
      nappe.position.set(pose.x * 0.5, 1.7, pose.z - 7 - i * 5.5);
      nappe.material.uniforms['dense'].value = voile * (0.75 - i * 0.05);
    });
  }

  dessiner(camera: Camera, sousLEau: Camera): void {
    this.eau.visible = false;
    this.rendu.setRenderTarget(this.reflet);
    this.rendu.render(this.scene, sousLEau);
    this.rendu.setRenderTarget(null);
    this.eau.visible = true;
    this.rendu.render(this.scene, camera);
  }

  liberer(): void {
    this.reflet.dispose();
  }
}
