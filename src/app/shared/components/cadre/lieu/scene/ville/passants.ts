import {
  type AnimationAction,
  AnimationMixer,
  type Camera,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  LoopPingPong,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  type Scene,
  TextureLoader,
  type Vector3,
  type WebGLRenderer,
} from 'three';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { u } from '../matieres';

interface Place {
  readonly nom: string;
  readonly x: number;
  readonly z: number;
  readonly tour: number;
  readonly trajet?: readonly [number, number];
}

interface Passant {
  readonly groupe: Group;
  readonly mixeur: AnimationMixer;
  readonly debout: AnimationAction;
  readonly pas: AnimationAction | null;
  readonly trajet: readonly [number, number] | undefined;
  but: 0 | 1;
  attente: number;
  effort: number;
}

export interface Passants {
  readonly teinter: () => void;
  readonly marcher: (secondes: number, camera: number) => void;
  readonly pieds: () => readonly Vector3[];
}

const RACINE = '/assets/3d/passants';
const PAS_PAR_SECONDE = 0.84;
const PAUSE = 5;

const PLACES: readonly Place[] = [
  { nom: 'claire', x: -6.4, z: -8.5, tour: 2.5 },
  { nom: 'samuel', x: -9, z: -13, tour: 0, trajet: [-13, -5] },
  { nom: 'adele', x: 7.6, z: -17.5, tour: -2.2 },
  { nom: 'nour', x: 8, z: -34, tour: 0, trajet: [4.6, 11.5] },
  { nom: 'henri', x: -9, z: -55, tour: 0, trajet: [-13, -5] },
  { nom: 'claire', x: 7.8, z: -60, tour: -2.4 },
  { nom: 'samuel', x: 8, z: -82, tour: 0, trajet: [4.6, 11.5] },
  { nom: 'adele', x: -7, z: -103, tour: 2.2 },
  { nom: 'nour', x: 8, z: -141, tour: 0, trajet: [6, 12] },
  { nom: 'henri', x: -9, z: -160, tour: 0, trajet: [-14, -8] },
];

const embrumer = (matiere: MeshStandardMaterial): void => {
  matiere.onBeforeCompile = (programme) => {
    programme.uniforms['hor'] = u.hor;
    programme.uniforms['mil'] = u.mil;
    programme.fragmentShader = programme.fragmentShader
      .replace('void main() {', 'uniform vec3 hor,mil;void main() {')
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nfloat br=1.-exp(-max(length(vViewPosition)-12.,0.)*.0085);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(mil,hor,.42),br*.92);',
      );
  };
};

const habiller = (nom: string, forme: Object3D, images: TextureLoader): void => {
  forme.traverse((noeud) => {
    if (!(noeud instanceof Mesh)) return;
    const partie = (noeud.material as MeshStandardMaterial).name;
    const carte = images.load(`${RACINE}/${nom}/${partie}-couleur.webp`);
    carte.flipY = false;
    const matiere = new MeshStandardMaterial({
      map: carte,
      roughness: 0.9,
      ...(partie === 'cheveux' && { alphaTest: 0.4, side: DoubleSide }),
    });
    embrumer(matiere);
    noeud.material = matiere;
    noeud.frustumCulled = false;
  });
};

const poserUnPassant = (place: Place, modele: GLTF, rang: number): Passant => {
  const groupe = new Group();
  const corps = clone(modele.scene);
  const [pose, marche] = modele.animations;
  const mixeur = new AnimationMixer(corps);
  const debout = mixeur.clipAction(pose).setLoop(LoopPingPong, Infinity).play();
  mixeur.setTime((rang * 1.7) % pose.duration);
  groupe.position.set(place.x, 0, place.z);
  groupe.rotation.y = place.tour;
  groupe.add(corps);
  return {
    groupe,
    mixeur,
    debout,
    pas: place.trajet && marche ? mixeur.clipAction(marche).play() : null,
    trajet: place.trajet,
    but: 1,
    attente: 0,
    effort: 0,
  };
};

const avancer = (passant: Passant, secondes: number): void => {
  const { pas, trajet, groupe } = passant;
  if (!pas || !trajet) return;
  const reste = trajet[passant.but] - groupe.position.x;
  const sens = Math.sign(reste);
  const cap = (sens * Math.PI) / 2;
  const arrive = Math.abs(reste) < 0.15;
  if (!arrive) groupe.rotation.y = MathUtils.damp(groupe.rotation.y, cap, 2.6, secondes);
  const elan = arrive ? 0 : Math.max(0, Math.cos(groupe.rotation.y - cap));
  passant.effort = MathUtils.damp(passant.effort, elan, 5, secondes);
  groupe.position.x += sens * PAS_PAR_SECONDE * passant.effort * secondes;
  passant.attente = arrive ? passant.attente + secondes : 0;
  if (passant.attente > PAUSE) passant.but = passant.but === 1 ? 0 : 1;
  pas.setEffectiveWeight(passant.effort);
  passant.debout.setEffectiveWeight(1 - passant.effort);
};

export async function amenerLesPassants(
  scene: Scene,
  rendu: WebGLRenderer,
  camera: Camera,
  petit: boolean,
): Promise<Passants> {
  const places = PLACES.filter((_, rang) => !petit || rang % 2 === 0 || rang < 2);
  const lecteur = new GLTFLoader();
  const images = new TextureLoader();
  const modeles = new Map<string, GLTF>();
  for (const nom of new Set(places.map((place) => place.nom))) {
    const modele = await lecteur.loadAsync(`${RACINE}/${nom}/forme.glb`);
    habiller(nom, modele.scene, images);
    modeles.set(nom, modele);
  }

  const passants = places.flatMap((place, rang) => {
    const modele = modeles.get(place.nom);
    return modele ? [poserUnPassant(place, modele, rang)] : [];
  });
  const lampe = new HemisphereLight(0xffffff, 0x222222, 1.6);
  const couchant = new DirectionalLight(0xffffff, 5);
  couchant.position.set(-6, 3, -9);
  scene.add(lampe, couchant, ...passants.map(({ groupe }) => groupe));
  await rendu.compileAsync(scene, camera);

  return {
    teinter: () => {
      lampe.color
        .copy(u.mil.value)
        .lerp(u.haut.value, 0.3)
        .lerp(u.hor.value, 0.25)
        .multiplyScalar(3.6);
      lampe.groundColor.copy(u.mil.value).multiplyScalar(1.6);
      couchant.color.copy(u.hor.value);
    },
    marcher: (secondes, camera) => {
      for (const passant of passants) {
        const ecart = passant.groupe.position.z - camera;
        passant.groupe.visible = ecart < 3 && ecart > -48;
        if (!passant.groupe.visible) continue;
        avancer(passant, secondes);
        passant.mixeur.update(secondes);
      }
    },
    pieds: () =>
      passants
        .filter(({ groupe, effort }) => groupe.visible && effort > 0.5)
        .map(({ groupe }) => groupe.position),
  };
}
