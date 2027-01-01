import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  type Material,
  Matrix4,
  Mesh,
  Object3D,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { haloMat, oiseauMat, pierre, tram, uni, vitre } from '../matieres';
import { formeDuTram, LONGUEUR_DU_TRAM, SOUFFLET, VOITURES } from './tram';

export const QUAI = 13;
const FACADE = 25;
const VOIE = 20;
const ECARTEMENT = 0.72;
const L = 4.2;

type Point = readonly [x: number, y: number, z: number];

const net = (g: BufferGeometry): BufferGeometry => {
  const x = g.index ? g.toNonIndexed() : g;
  const r = new BufferGeometry();
  for (const k of ['position', 'normal', 'uv'] as const) r.setAttribute(k, x.getAttribute(k));
  return r;
};
const boite = (l: number, h: number, p: number, x: number, y: number, z: number): BufferGeometry =>
  net(new BoxGeometry(l, h, p).translate(x, y, z));
const tri = (points: readonly Point[]): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(points.length * 2), 2));
  g.computeVertexNormals();
  return g;
};
const pan = (a: Point, b: Point, c: Point, d: Point): BufferGeometry => tri([a, b, c, a, c, d]);
const plaque = (forme: Shape, p: number, x: number, y: number, z: number): BufferGeometry =>
  net(
    new ExtrudeGeometry(forme, { depth: p, bevelEnabled: false, curveSegments: 8 }).translate(
      x,
      y,
      z,
    ),
  );
const trou = (l: number, y0: number, h: number, bombe: number): Path => {
  const p = new Path();
  p.moveTo(-l, y0);
  p.lineTo(l, y0);
  p.lineTo(l, y0 + h);
  if (bombe === 1) p.absarc(0, y0 + h, l, 0, Math.PI, false);
  else p.quadraticCurveTo(0, y0 + h + bombe, -l, y0 + h);
  p.lineTo(-l, y0);
  return p;
};
const fronton = (l: number, h: number): Shape => {
  const s = new Shape();
  s.moveTo(-l, 0);
  s.lineTo(l, 0);
  s.lineTo(0, h);
  return s;
};

const travee = (): readonly BufferGeometry[] => {
  const mur = new Shape();
  mur.moveTo(-L / 2, 0);
  mur.lineTo(L / 2, 0);
  mur.lineTo(L / 2, 14.4);
  mur.lineTo(-L / 2, 14.4);
  mur.holes.push(trou(1.15, 0.25, 3, 1), trou(0.72, 6.7, 3, 0.35), trou(0.66, 11.5, 1.75, 0.2));
  const pi = [
    plaque(mur, 0.5, 0, 0, -0.5),
    boite(L, 0.34, 0.5, 0, 5.72, 0.12),
    boite(L, 0.12, 0.7, 0, 5.94, 0.2),
  ];
  for (const s of [-1, 1])
    pi.push(
      boite(0.3, 7.7, 0.2, s * 1.95, 10, 0.1),
      boite(0.38, 0.5, 0.3, s * 1.91, 13.7, 0.15),
      boite(0.36, 0.45, 0.28, s * 1.92, 6.25, 0.14),
      boite(0.14, 3.1, 0.14, s * 0.86, 8.2, 0.05),
      boite(0.12, 1.9, 0.12, s * 0.79, 12.4, 0.04),
    );
  pi.push(
    boite(0.42, 0.62, 0.34, 0, 4.62, 0.12),
    plaque(fronton(1.12, 0.5), 0.3, 0, 10.18, 0),
    boite(2.24, 0.13, 0.36, 0, 10.12, 0.14),
    boite(1.75, 0.12, 0.26, 0, 13.55, 0.1),
    boite(1.6, 0.12, 0.2, 0, 11.42, 0.08),
  );
  pi.push(
    boite(L, 0.22, 0.34, 0, 14.4, 0.14),
    boite(L, 0.2, 0.62, 0, 14.62, 0.28),
    boite(L, 0.16, 0.9, 0, 14.8, 0.42),
    boite(L, 0.14, 0.34, 0, 15.8, 0.2),
    boite(0.46, 0.95, 0.42, -1.87, 15.35, 0.2),
    boite(0.46, 0.95, 0.42, 1.87, 15.35, 0.2),
  );
  for (let i = 0; i < 7; i++)
    pi.push(
      net(
        new CylinderGeometry(0.09, 0.12, 0.82, 5, 1, true).translate(-1.35 + i * 0.45, 15.3, 0.2),
      ),
    );
  pi.push(boite(1.5, 2, 0.24, 0, 17, -0.55), plaque(fronton(0.95, 0.5), 0.4, 0, 18, -0.75));
  const to = [
    pan([-L / 2, 15.4, -0.5], [L / 2, 15.4, -0.5], [L / 2, 19.4, -2.6], [-L / 2, 19.4, -2.6]),
    pan([-L / 2, 19.4, -2.6], [L / 2, 19.4, -2.6], [L / 2, 20.4, -7], [-L / 2, 20.4, -7]),
  ];
  const fe = [
    net(new BoxGeometry(1.7, 0.05, 0.05).translate(0, 7.62, 0.42)),
    net(new BoxGeometry(1.7, 0.05, 0.05).translate(0, 6.74, 0.42)),
  ];
  for (let i = 0; i < 11; i++)
    fe.push(net(new BoxGeometry(0.022, 0.86, 0.022).translate(-0.8 + i * 0.16, 7.18, 0.42)));
  fe.push(boite(1.8, 0.1, 0.5, 0, 6.68, 0.2));
  const vi = [
    net(new PlaneGeometry(2.3, 4.2).translate(0, 2.35, -0.42)),
    net(new PlaneGeometry(1.44, 3.4).translate(0, 8.4, -0.42)),
    net(new PlaneGeometry(1.32, 2.1).translate(0, 12.5, -0.42)),
    net(new PlaneGeometry(0.9, 1.4).translate(0, 17, -0.42)),
  ];
  return [pi, to, fe, vi].map((g) => mergeGeometries(g));
};

const joueDeToit = (x: number): BufferGeometry[] => {
  const pied: Point = [x, 14.8, -7];
  const contour: readonly Point[] = [
    [x, 14.8, -0.2],
    [x, 15.4, -0.5],
    [x, 19.4, -2.6],
    [x, 20.4, -7],
  ];
  return contour.slice(1).map((point, i) => tri([pied, contour[i], point]));
};

const lampadaire = (): readonly [fut: BufferGeometry, verre: BufferGeometry] => {
  const profil = [
    [0.3, 0],
    [0.3, 0.18],
    [0.2, 0.3],
    [0.17, 0.9],
    [0.22, 1],
    [0.1, 1.15],
    [0.07, 2.2],
    [0.055, 4],
    [0.1, 4.05],
    [0.05, 4.15],
  ].map(([x, y]) => new Vector2(x, y));
  const fut = [net(new LatheGeometry(profil, 10))];
  const verre: BufferGeometry[] = [];
  for (const [x, z, y] of [
    [0, 0, 4.2],
    [0, -0.62, 3.75],
    [0, 0.62, 3.75],
  ]) {
    if (z) fut.push(boite(0.05, 0.05, 0.62, x, y - 0.05, z / 2));
    fut.push(
      net(new CylinderGeometry(0.02, 0.23, 0.2, 6).translate(x, y + 0.56, z)),
      net(new CylinderGeometry(0.1, 0.04, 0.12, 6).translate(x, y - 0.02, z)),
    );
    verre.push(net(new CylinderGeometry(0.19, 0.1, 0.42, 6).translate(x, y + 0.25, z)));
  }
  return [mergeGeometries(fut), mergeGeometries(verre)];
};

const rangee = (geo: BufferGeometry, mat: Material, places: readonly Matrix4[]): InstancedMesh => {
  const m = new InstancedMesh(geo, mat, places.length);
  places.forEach((p, i) => m.setMatrixAt(i, p));
  m.frustumCulled = false;
  return m;
};

export interface Quai {
  readonly monde: Group;
  readonly vivre: (temps: number, camera: number) => void;
}

export const batirLeQuai = (petit: boolean): Quai => {
  const monde = new Group();
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2);
  const places: Matrix4[] = [];
  const pavillons: number[] = [];
  for (let i = 0; i < 54; i++) {
    const r = ((i % 13) + 13) % 13;
    const saillie = r >= 5 && r <= 7;
    const z = 12 - i * L;
    places.push(
      new Matrix4().compose(
        new Vector3(FACADE - (saillie ? 1.3 : 0), 0, z),
        q,
        new Vector3(1, saillie ? 1.07 : 1, 1),
      ),
    );
    if (r === 6) pavillons.push(z);
  }
  const [pi, to, fe, vi] = travee();
  const blonde = pierre('#d9bd92');
  const ardoise = pierre('#59667c', { lumiere: 0, joints: 0 });
  const fer = uni('#15181f');
  monde.add(
    rangee(pi, blonde, places),
    rangee(to, ardoise, places),
    rangee(fe, fer, places),
    rangee(vi, vitre(), places),
  );
  const couronne = mergeGeometries([
    plaque(fronton(6.9, 2.6), 0.7, 0, 15, -0.2),
    plaque(fronton(6.2, 2.1), 0.2, 0, 15.15, 0.5),
    boite(13.8, 0.3, 1.2, 0, 14.95, 0.35),
    boite(0.7, 14.6, 1.2, -6.5, 7.4, -0.75),
    boite(0.7, 14.6, 1.2, 6.5, 7.4, -0.75),
  ]);
  monde.add(
    rangee(
      couronne,
      blonde,
      pavillons.map((z) =>
        new Matrix4().compose(new Vector3(FACADE - 1.35, 1.05, z), q, new Vector3(1, 1, 1)),
      ),
    ),
  );
  monde.add(
    rangee(
      mergeGeometries([...joueDeToit(-1.5 * L), ...joueDeToit(1.5 * L)]),
      ardoise,
      pavillons.map((z) =>
        new Matrix4().compose(new Vector3(FACADE - 1.3, 0, z), q, new Vector3(1, 1.07, 1)),
      ),
    ),
  );
  const chem = mergeGeometries([
    boite(1.6, 3, 0.8, 2.1, 20.4, -3.4),
    boite(1.8, 0.2, 1, 2.1, 21.9, -3.4),
    boite(0.25, 0.5, 0.25, 1.7, 22.2, -3.4),
    boite(0.25, 0.5, 0.25, 2.4, 22.2, -3.4),
  ]);
  monde.add(
    rangee(
      chem,
      blonde,
      places.filter((_, i) => i % 4 === 1),
    ),
  );

  const [fut, verre] = lampadaire();
  const pieds = Array.from({ length: 20 }, (_, i) =>
    new Matrix4().makeTranslation(QUAI + 2.2, 0, 11 - i * 11),
  );
  monde.add(rangee(fut, fer, pieds), rangee(verre, uni('#ffffff', 1), pieds));
  const halo = haloMat();
  const halos = rangee(
    new PlaneGeometry(petit ? 3.4 : 3.8, petit ? 3.4 : 3.8),
    halo,
    pieds.map((p) =>
      p.clone().setPosition(QUAI + 2, 4.3, new Vector3().setFromMatrixPosition(p).z + 0.3),
    ),
  );
  halos.renderOrder = 5;
  monde.add(halos);

  const bord = new Mesh(
    new BoxGeometry(0.42, 0.13, 240),
    pierre('#8f8a80', { lumiere: 0, joints: 0 }),
  );
  bord.position.set(QUAI + 0.1, 0.065, -100);
  monde.add(bord);
  const acier = pierre('#a9adb3', { lumiere: 0, joints: 0 });
  for (const cote of [-1, 1]) {
    const rail = new Mesh(new BoxGeometry(0.09, 0.03, 240), acier);
    rail.position.set(VOIE + cote * ECARTEMENT, 0.015, -100);
    monde.add(rail);
  }
  const { caisse, toiture } = formeDuTram();
  const rame = new Group();
  const lueurs = new Mesh(new PlaneGeometry(3.6, 2.2), halo);
  lueurs.position.set(0, 0.95, LONGUEUR_DU_TRAM / 2 + 0.1);
  lueurs.renderOrder = 5;
  rame.add(
    new Mesh(caisse, tram(LONGUEUR_DU_TRAM, VOITURES, SOUFFLET)),
    new Mesh(toiture, uni('#8b9097')),
    lueurs,
  );
  rame.position.set(VOIE, 0, -150);
  monde.add(rame);

  const aile = new BufferGeometry();
  aile.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([
        -0.34, 0, 0.05, 0, 0, -0.09, 0, 0, 0.08, 0.34, 0, 0.05, 0, 0, 0.08, 0, 0, -0.09,
      ]),
      3,
    ),
  );
  const N = petit ? 26 : 46;
  aile.setAttribute('ph', new BufferAttribute(new Float32Array(6), 1));
  const vol = new InstancedMesh(aile, oiseauMat(), N);
  vol.frustumCulled = false;
  monde.add(vol);
  const un = new Object3D();
  const graines = Array.from({ length: N }, (_, i) => [
    Math.sin(i * 12.9) * 0.5,
    Math.sin(i * 78.2) * 0.5,
    Math.sin(i * 37.7) * 0.5,
  ]);

  return {
    monde,
    vivre: (t, z) => {
      rame.position.z = ((t * 6 + 165) % 330) - 250;
      const a = t * 0.11;
      graines.forEach(([gx, gy, gz], i) => {
        const b = a + gx * 0.55 + Math.sin(t * 0.3 + gy * 9) * 0.06;
        un.position.set(
          -24 + Math.cos(b) * 26 + gz * 6,
          15 + gy * 7 + Math.sin(t * 0.5 + gx * 8) * 1.4,
          z - 52 + Math.sin(b) * 13 + gx * 5,
        );
        un.rotation.set(0, -b + Math.PI, 0);
        un.updateMatrix();
        vol.setMatrixAt(i, un.matrix);
      });
      vol.instanceMatrix.needsUpdate = true;
    },
  };
};
