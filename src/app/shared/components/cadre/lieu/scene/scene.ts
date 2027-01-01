import {
  LinearSRGBColorSpace,
  MathUtils,
  NoToneMapping,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  type Cadre,
  etapesDuRecit,
  leveeDeLImage,
  lisse,
  plongeeDe,
  type Pose,
  poseDe,
} from './camera';
import {
  estLaRonde,
  estUnePage,
  type PointDeVue,
  type ReglagesDeLaScene,
  RONDE,
  type SceneDuLieu,
} from './contrat-de-la-scene';
import { Decor } from './decor';
import { u } from './matieres';
import { reseauLent } from '../appareil/debit';
import { Finesse } from '../appareil/finesse';
import { amenerLesPassants, type Passants } from './ville/passants';
import { batirLeQuai } from './ville/quai';
import { Ronde } from './ronde';
import { APPRENDRE, PAS, PROFONDEUR_DU_NOM, type Station, Stations } from './stations';

const PIXELS_AU_PLUS = 4_000_000;
const ENTRE_DEUX_GOUTTES = 85;
const INTRODUCTION_EN_REM = 9.2;
const SANS_ATTENDRE = 1e4;
const RATTRAPAGE_PAR_IMAGE = 0.25;
const CENTRE = new Vector2();
const RESERVE = '--au-dessus-du-bandeau';

const finesseDeDepart = (petit: boolean): number =>
  Math.min(
    devicePixelRatio || 1,
    petit ? 1.75 : Math.max(1, Math.sqrt(PIXELS_AU_PLUS / (innerWidth * innerHeight))),
  );

class SceneEnMarche implements SceneDuLieu {
  private readonly petit = Math.min(innerWidth, innerHeight) < 700;
  private readonly rendu: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(36, 1, 0.1, 600);
  private readonly sousLEau = new PerspectiveCamera(36, 1, 0.1, 600);
  private readonly quai = batirLeQuai(this.petit);
  private readonly decor: Decor;
  private readonly stations: Stations;
  private readonly ronde: Ronde;
  private readonly rayon = new Raycaster();
  private readonly surface = new Plane(new Vector3(0, 1, 0), 0);
  private readonly fin = new AbortController();
  private readonly pointeur = new Vector2();
  private readonly regard = new Vector2();
  private passants: Passants | null = null;
  private pose: Pose | null = null;
  private page: string | null = null;
  private cadre: Cadre = { etroit: false, tangente: 1, proportion: 1, introduction: 0 };
  private taille = { largeur: innerWidth, hauteur: innerHeight };
  private etapes: ReturnType<typeof etapesDuRecit> = [];
  private levee = 0;
  private enRonde = false;
  private nom = '';
  private consigne: number | null = null;
  private readonly finesse = new Finesse(finesseDeDepart(this.petit));
  private aRedessiner = true;
  private aMesurer = false;
  private stable = false;
  private derniereImage = 0;
  private derniereGoutte = 0;

  constructor(private readonly reglages: ReglagesDeLaScene) {
    this.rendu = new WebGLRenderer({
      canvas: reglages.toile,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.rendu.outputColorSpace = LinearSRGBColorSpace;
    this.rendu.toneMapping = NoToneMapping;
    this.rendu.debug.checkShaderErrors = false;
    this.decor = new Decor(this.scene, this.rendu, this.petit);
    this.scene.add(this.quai.monde);
    this.stations = new Stations(this.scene, this.rendu, reglages.projets, reglages.textes.duel);
    this.ronde = new Ronde(this.stations, reglages.ronde);
    this.stations.imageArrivee = () => this.reveiller();
  }

  async demarrer(): Promise<void> {
    this.mesurer(true);
    this.placer(0.016);
    await this.rendu.compileAsync(this.scene, this.camera);
    if (this.fin.signal.aborted) return;
    this.derniereImage = performance.now();
    const { signal } = this.fin;
    const taille = new ResizeObserver(() => {
      this.aMesurer = true;
      this.reveiller();
    });
    taille.observe(this.reglages.toile);
    signal.addEventListener('abort', () => taille.disconnect());
    addEventListener('pointermove', (geste) => this.effleurer(geste), { signal, passive: true });
    requestAnimationFrame((instant) => this.image(instant));
    const suite = (): void => void this.peupler();
    if ('requestIdleCallback' in window) requestIdleCallback(suite, { timeout: 1500 });
    else setTimeout(suite, 200);
  }

  ecrireLeNom(nom: string): void {
    this.nom = nom;
    this.stations.ecrire(
      'nom',
      [nom || this.reglages.textes.nom],
      this.cadre.etroit ? 9 : 9.6,
      PROFONDEUR_DU_NOM,
    );
    this.reveiller();
  }

  dresserLePodium(podium: Parameters<SceneDuLieu['dresserLePodium']>[0]): void {
    this.stations.dresserLePodium(podium);
    this.reveiller();
  }

  reveiller(): void {
    this.aRedessiner = true;
  }

  choisirLaConsigne(rang: number | null): void {
    this.consigne = rang;
    this.stations.feuilles[0].coulee = rang !== null;
    this.reveiller();
  }

  consigneSous(evenement: MouseEvent): number | null {
    this.viser(evenement);
    const plans = this.stations.feuilles.map(({ plan }) => plan);
    const [touche] = this.rayon.intersectObjects(plans);
    return touche ? plans.findIndex((plan) => plan === touche.object) : null;
  }

  arreter(): void {
    this.fin.abort();
    this.decor.liberer();
    this.rendu.dispose();
  }

  private async peupler(): Promise<void> {
    const receptions = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    try {
      const passants = reseauLent(receptions)
        ? null
        : await amenerLesPassants(this.scene, this.rendu, this.camera, this.petit);
      if (!this.fin.signal.aborted) this.passants = passants;
    } catch {
      this.passants = null;
    }
    this.stable = true;
    this.reveiller();
  }

  private mesurer(premiere = false): void {
    const { toile, textes } = this.reglages;
    const largeur = toile.clientWidth || innerWidth;
    const hauteur = toile.clientHeight || innerHeight;
    const proportion = largeur / hauteur;
    this.taille = { largeur, hauteur };
    for (const camera of [this.camera, this.sousLEau]) {
      camera.aspect = proportion;
      camera.updateProjectionMatrix();
    }
    this.aMesurer = false;
    this.rendu.setPixelRatio(this.finesse.valeur);
    this.rendu.setSize(largeur, hauteur, false);
    this.decor.mesurer();

    const etroit = proportion < 0.85;
    const bascule = premiere || etroit !== this.cadre.etroit;
    const tangente = Math.tan((this.camera.fov * Math.PI) / 360);
    const racine = getComputedStyle(document.documentElement);
    const reserve = Number.parseFloat(racine.getPropertyValue(RESERVE)) || 0;
    const introduction =
      (INTRODUCTION_EN_REM * Number.parseFloat(racine.fontSize) + reserve) / hauteur;
    this.cadre = { etroit, tangente, proportion, introduction };
    if (bascule) {
      this.stations.ecrire('titre', textes.titre[etroit ? 'etroit' : 'large'], 10, 0);
      this.ecrireLeNom(this.nom);
      this.stations.disposer(etroit);
    }
    this.etapes = etapesDuRecit(this.stations, this.cadre);
    this.reveiller();
  }

  private viser({ clientX, clientY }: MouseEvent): void {
    this.pointeur.set((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2);
    this.rayon.setFromCamera(this.pointeur, this.camera);
  }

  private effleurer(geste: PointerEvent): void {
    const instant = performance.now();
    if (this.reglages.calme || instant - this.derniereGoutte < ENTRE_DEUX_GOUTTES) return;
    this.viser(geste);
    const point = this.rayon.ray.intersectPlane(this.surface, new Vector3());
    if (!point || point.distanceTo(this.camera.position) > 40) return;
    this.derniereGoutte = instant;
    this.decor.goutte(point.x, point.z);
  }

  private image(instant: number): void {
    if (this.fin.signal.aborted) return;
    requestAnimationFrame((suivant) => this.image(suivant));
    const duree = instant - this.derniereImage;
    this.derniereImage = instant;
    if (document.hidden) return;
    if (this.reglages.masquee()) {
      this.finesse.oublier();
      return;
    }
    const { calme } = this.reglages;
    if (calme && !this.aRedessiner) return;
    this.aRedessiner = false;
    if (this.aMesurer) this.mesurer();
    if (this.stable && this.finesse.baisseApres(duree)) this.mesurer();
    this.animer(calme ? 0 : Math.min(RATTRAPAGE_PAR_IMAGE, duree / 1000));
  }

  private animer(secondes: number): void {
    u.t.value += secondes;
    const pose = this.placer(secondes);
    this.quai.vivre(u.t.value, pose.z);
    if (this.passants) {
      this.passants.teinter();
      this.passants.marcher(secondes, pose.z);
      if (secondes > 0 && MathUtils.seededRandom() < 0.045) {
        for (const { x, z } of this.passants.pieds()) this.decor.goutte(x, z);
      }
    }
    this.decor.dessiner(this.camera, this.sousLEau);
  }

  private placer(secondes: number): Pose {
    const vue = this.reglages.pointDeVue();
    const pose = this.approcher(vue, secondes);
    this.releverLImage(vue, secondes);
    for (const station of this.stations.toutes) this.lever(station, vue, pose, secondes);
    this.poserLesFeuilles(secondes);
    this.orienter(vue, pose, secondes);
    this.enRonde = estLaRonde(vue);
    this.decor.suivre(pose, this.camera, this.cadre.etroit, vue);
    return pose;
  }

  private releverLImage(vue: PointDeVue, secondes: number): void {
    const avant = this.levee;
    if (estLaRonde(vue)) this.levee = this.ronde.placer(vue, this.cadre, this.taille);
    else {
      const vitesse = this.enRonde ? SANS_ATTENDRE : 3.2;
      const levee = this.tendre(avant, leveeDeLImage(vue, this.cadre), vitesse, secondes);
      this.levee = levee < 0.0001 ? 0 : levee;
    }
    if (this.levee === avant) return;
    const { proportion } = this.cadre;
    this.camera.setViewOffset(proportion, 1, 0, this.levee, proportion, 1);
    this.sousLEau.setViewOffset(proportion, 1, 0, -this.levee, proportion, 1);
  }

  private approcher(vue: PointDeVue, secondes: number): Pose {
    const { calme } = this.reglages;
    const but = estLaRonde(vue)
      ? this.ronde.poseDe(vue)
      : poseDe(vue, this.stations, this.etapes, this.cadre, calme);
    const page = estUnePage(vue) ? vue.page : null;
    const avant = this.pose;
    const ecart = avant ? Math.abs(but.z - avant.z) : Infinity;
    const saut = ecart > PAS * 1.7 || (page !== this.page && ecart > PAS);
    this.page = page;
    if (!avant || saut || calme) {
      this.pose = but;
      return but;
    }
    const glisser = (cle: keyof Pose): number =>
      MathUtils.damp(avant[cle], but[cle], page ? 3.2 : 6.5, secondes);
    this.pose = {
      x: glisser('x'),
      y: glisser('y'),
      z: glisser('z'),
      tour: glisser('tour'),
      lueur: glisser('lueur'),
    };
    return this.pose;
  }

  private hauteurVoulue(station: Station, vue: PointDeVue, { lueur }: Pose): number {
    if (station.coulee) return 0;
    return estUnePage(vue)
      ? Number(this.montreeEnPage(station, vue.page))
      : this.hauteurDansLeRecit(station, vue.chapitre, lueur);
  }

  private montreeEnPage({ repere, depoche }: Station, page: string): boolean {
    if (typeof repere === 'string') return page === repere;
    if (repere === APPRENDRE) return page === 'apprendre';
    return this.stations.projets[repere - 1].cle === page && (this.cadre.etroit || !depoche);
  }

  private hauteurDansLeRecit({ repere, retard }: Station, chapitre: number, lueur: number): number {
    if (typeof repere === 'string') {
      return Number((repere === 'titre' && lueur < 0.97) || (repere === 'nom' && lueur > 5.4));
    }
    if (repere === APPRENDRE && chapitre === APPRENDRE) return 1;
    return lisse((lueur - (repere - 1) - 0.12 - retard * 0.5) / 0.7);
  }

  private lever(station: Station, vue: PointDeVue, pose: Pose, secondes: number): void {
    const { plan, hauteur, largeur, repere, fond } = station;
    const enPage = estUnePage(vue);
    const voulue = this.hauteurVoulue(station, vue, pose);
    const avant = station.levee;
    const vitesse = this.vitesseDeLevee(station, vue);
    station.levee = this.tendre(avant, voulue, vitesse, secondes);
    plan.visible = station.levee > 0.002;
    plan.position.y = hauteur / 2 + fond - (1 - station.levee) * (hauteur + 0.2);

    const enRoute = station.levee > 0.02 && station.levee < 0.985;
    if (enRoute && Math.abs(station.levee - avant) > 0.0012 && MathUtils.seededRandom() < 0.07) {
      this.decor.goutte(
        plan.position.x + (MathUtils.seededRandom() - 0.5) * largeur,
        plan.position.z,
      );
    }
    if (repere !== RONDE) this.demanderLImage(station, enPage ? voulue > 0 : null, pose.lueur);
  }

  private vitesseDeLevee({ repere, coulee }: Station, vue: PointDeVue): number {
    if ((repere === RONDE) !== estLaRonde(vue)) return SANS_ATTENDRE;
    return typeof repere === 'number' && !estUnePage(vue) && !coulee ? 9 : 3.4;
  }

  private demanderLImage(station: Station, montree: boolean | null, lueur: number): void {
    if (montree !== null) {
      if (!montree) return;
      this.stations.charger(station, 1);
      this.stations.charger(station, 2);
      return;
    }
    if (typeof station.repere !== 'number') return;
    const distance = Math.abs(station.repere - lueur);
    if (distance < 1.3) this.stations.charger(station, 1);
    if (distance < 0.45) this.stations.charger(station, 2);
  }

  private tendre(de: number, vers: number, vitesse: number, secondes: number): number {
    return this.reglages.calme ? vers : MathUtils.damp(de, vers, vitesse, secondes);
  }

  private poserLesFeuilles(secondes: number): void {
    const choisie = this.consigne !== null;
    this.stations.feuilles.forEach(({ plan }, rang) => {
      const bonne = rang === 1;
      const { elu } = plan.material.uniforms;
      elu.value = this.tendre(elu.value as number, choisie && bonne ? 1 : 0, 2.5, secondes);
      if (bonne && !this.cadre.etroit) {
        plan.position.x = this.tendre(plan.position.x, choisie ? 2.6 : 3.95, 2, secondes);
      }
    });
  }

  private orienter(vue: PointDeVue, pose: Pose, secondes: number): void {
    const { camera, sousLEau, regard, pointeur } = this;
    if (!this.reglages.calme) {
      regard.x = MathUtils.damp(regard.x, pointeur.x, 2.4, secondes);
      regard.y = MathUtils.damp(regard.y, pointeur.y, 2.4, secondes);
    }
    const { x, y } = estLaRonde(vue) ? CENTRE : regard;
    camera.position.set(pose.x + x * 0.22, pose.y + y * 0.09, pose.z);
    const plongee = plongeeDe(this.cadre);
    camera.rotation.set(plongee, pose.tour - x * 0.014, 0, 'YXZ');
    sousLEau.position.set(camera.position.x, -camera.position.y, camera.position.z);
    sousLEau.rotation.set(-plongee, camera.rotation.y, 0, 'YXZ');
  }
}

export async function creerLaScene(reglages: ReglagesDeLaScene): Promise<SceneDuLieu> {
  const scene = new SceneEnMarche(reglages);
  await scene.demarrer();
  return scene;
}
