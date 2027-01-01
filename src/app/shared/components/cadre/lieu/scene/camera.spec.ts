import { routes } from '../../../../../app.routes';
import { REALISATIONS } from '../../../../../features/projets/realisations.data';
import { ambianceDuLieu } from '../ambiances';
import { type Cadre, etapesDuRecit, lisse, poseDe } from './camera';
import type { ProjetDresse, Stations } from './stations';

const LARGE: Cadre = {
  etroit: false,
  tangente: Math.tan(Math.PI / 10),
  proportion: 1.6,
  introduction: 0.25,
};
const ETROIT: Cadre = { ...LARGE, etroit: true, proportion: 0.46 };

const PROJETS: readonly ProjetDresse[] = [
  { cle: 'atlanticbike', rang: 1, cote: 1, x: 3.05, z: -23, trio: false, telephone: null },
  { cle: 'musaium', rang: 2, cote: -1, x: -3.05, z: -46, trio: true, telephone: null },
];

const stations = {
  projets: PROJETS,
  aUnPodium: (cle: string) => cle === 'portail-eg',
} as unknown as Stations;

const poseEn = (page: string, cadre = LARGE) =>
  poseDe({ page, lueur: 2 }, stations, etapesDuRecit(stations, cadre), cadre, false);

describe('LIEU-1 · la caméra a un point de vue pour chaque page de la vitrine', () => {
  it('LIEU-1 · chaque page de la vitrine a sa propre vue du quai', () => {
    const fiches = REALISATIONS.map(({ slug }) => slug);
    const pages = new Set(
      routes
        .map(({ data }) => data?.['lieu'] as string | undefined)
        .filter((lieu) => lieu && lieu !== 'accueil' && !fiches.includes(lieu)),
    );
    const vues = [...pages].map((page) => JSON.stringify(poseEn(page as string)));

    expect(pages.size).toBe(7);
    expect(new Set(vues).size).toBe(7);
    expect(vues).not.toContain(JSON.stringify(poseEn('portail-eg')));
  });

  it('LIEU-1 · la fiche d un projet se regarde de face, devant ses écrans', () => {
    for (const cadre of [LARGE, ETROIT]) {
      for (const { cle, z } of PROJETS) {
        const pose = poseEn(cle, cadre);

        expect(pose.tour).withContext(cle).toBe(0);
        expect(pose.z)
          .withContext(cle)
          .toBeGreaterThan(z + 1);
        expect(pose.lueur).withContext(cle).toBe(2);
      }
    }
  });

  it('RES-1 · la fiche d un projet du récit garde la lumière de son chapitre', () => {
    const chapitres = ['atlanticbike', 'maria-naumenko', 'gestion-de-chais', 'musaium'];

    expect(chapitres.map(ambianceDuLieu)).toEqual([1, 2, 3, 4]);
    const pages = ['travaux', 'diagnostic', 'creer', 'journal', 'apprendre', 'contact', 'tim'];

    expect(pages.map(ambianceDuLieu)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it('LIEU-3 · en mouvement réduit, on passe d une étape à l autre sans glisser', () => {
    const etapes = etapesDuRecit(stations, LARGE);
    const aMiChemin = (passage: number) =>
      poseDe({ chapitre: 0, passage, lecture: 0 }, stations, etapes, LARGE, true).z;

    expect(aMiChemin(0.4)).toBe(etapes[0].z);
    expect(aMiChemin(0.6)).toBeCloseTo(etapes[1].z, 6);
  });

  it('LIEU-1 · un mouvement part et arrive en douceur, sans dépasser', () => {
    expect([-1, 0, 0.5, 1, 2].map(lisse)).toEqual([0, 0, 0.5, 1, 1]);
  });
});
