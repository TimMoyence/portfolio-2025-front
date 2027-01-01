import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, MathUtils } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LONGUEUR_DU_TRAM = 40;
export const VOITURES = 5;
export const SOUFFLET = 0.55;

const NEZ = 2.6;
const NEZ_AU_TOIT = 0.9;
const COUPES_DU_NEZ = 9;

const FLANC: readonly (readonly [x: number, y: number])[] = [
  [1.08, 0.22],
  [1.18, 0.45],
  [1.22, 0.95],
  [1.22, 1.3],
  [1.2, 2],
  [1.15, 2.7],
  [1.06, 3.02],
  [0.88, 3.24],
  [0.6, 3.36],
  [0.25, 3.41],
];

const PROFIL = [...FLANC, ...FLANC.map(([x, y]) => [-x, y] as const).reverse()];

interface Coupe {
  readonly z: number;
  readonly serre: number;
  readonly nez: number;
}

const enNez = (coupe: number, sens: 1 | -1): Coupe => {
  const nez = Math.sin((coupe / COUPES_DU_NEZ) * (Math.PI / 2));
  return { z: sens * (LONGUEUR_DU_TRAM / 2 - NEZ), serre: 1 - 0.46 * nez ** 3.2, nez: sens * nez };
};

const avanceeDuNez = (y: number): number =>
  MathUtils.lerp(NEZ, NEZ_AU_TOIT, MathUtils.smoothstep(y, 1, 3.4));

const coupes = (): readonly Coupe[] => {
  const rangs = Array.from({ length: COUPES_DU_NEZ + 1 }, (_, i) => i);
  const voiture = LONGUEUR_DU_TRAM / VOITURES;
  const soufflets = Array.from({ length: VOITURES - 1 }, (_, i) => {
    const z = -LONGUEUR_DU_TRAM / 2 + voiture * (i + 1);
    return [
      { z: z - SOUFFLET / 2, serre: 1, nez: 0 },
      { z: z - SOUFFLET / 2, serre: 0.92, nez: 0 },
      { z: z + SOUFFLET / 2, serre: 0.92, nez: 0 },
      { z: z + SOUFFLET / 2, serre: 1, nez: 0 },
    ];
  }).flat();
  return [
    ...rangs.map((rang) => enNez(COUPES_DU_NEZ - rang, -1)),
    ...soufflets,
    ...rangs.map((rang) => enNez(rang, 1)),
  ];
};

const caisse = (): BufferGeometry => {
  const tranches = coupes();
  const tour = PROFIL.length;
  const points = tranches.flatMap(({ z, serre, nez }) =>
    PROFIL.flatMap(([x, y]) => [x * serre, y, z + nez * avanceeDuNez(y)]),
  );
  const faces: number[] = [];
  for (let coupe = 0; coupe < tranches.length - 1; coupe++) {
    for (let point = 0; point < tour - 1; point++) {
      const a = coupe * tour + point;
      const b = a + tour;
      faces.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const dernier = (tranches.length - 1) * tour;
  for (let point = 0; point < FLANC.length - 1; point++) {
    const enFace = tour - 1 - point;
    faces.push(enFace, point + 1, point, enFace, enFace - 1, point + 1);
    faces.push(dernier + point, dernier + point + 1, dernier + enFace);
    faces.push(dernier + point + 1, dernier + enFace - 1, dernier + enFace);
  }
  const forme = new BufferGeometry();
  forme.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  forme.setAttribute('uv', new BufferAttribute(new Float32Array(tranches.length * tour * 2), 2));
  forme.setIndex(faces);
  forme.computeVertexNormals();
  return forme;
};

const toiture = (): BufferGeometry => {
  const voiture = LONGUEUR_DU_TRAM / VOITURES;
  const pieces: BufferGeometry[] = [];
  for (let i = 0; i < VOITURES; i++) {
    const z = -LONGUEUR_DU_TRAM / 2 + voiture * (i + 0.5);
    pieces.push(
      new BoxGeometry(1.35, 0.26, 2.5).translate(0, 3.5, z - 1.1),
      new BoxGeometry(1.1, 0.2, 1.5).translate(0, 3.46, z + 1.4),
    );
    for (const sens of [-1, 1]) {
      for (const cote of [-1, 1]) {
        pieces.push(
          new CylinderGeometry(0.29, 0.29, 0.12, 12)
            .rotateZ(Math.PI / 2)
            .translate(cote * 0.98, 0.29, z + sens * 0.95),
        );
      }
    }
  }
  return mergeGeometries(pieces);
};

export interface FormeDuTram {
  readonly caisse: BufferGeometry;
  readonly toiture: BufferGeometry;
}

export const formeDuTram = (): FormeDuTram => ({ caisse: caisse(), toiture: toiture() });
