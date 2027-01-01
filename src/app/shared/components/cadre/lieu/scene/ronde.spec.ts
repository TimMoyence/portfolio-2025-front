import type { Cadre } from './camera';
import type { PlaceDeLaRonde, VueDeLaRonde } from './contrat-de-la-scene';
import { Ronde } from './ronde';
import type { Station, Stations } from './stations';

const TOILE = { largeur: 1440, hauteur: 900 };
const CADRE: Cadre = {
  etroit: false,
  tangente: Math.tan(Math.PI / 10),
  proportion: 1.6,
  introduction: 0,
};
const CLES = ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept'];

const vue = (rangAuMilieu: number): VueDeLaRonde => ({
  page: 'ronde',
  fiche: 'un',
  lueur: 1,
  places: CLES.map((cle, rang): PlaceDeLaRonde => ({
    cle,
    milieu: TOILE.largeur / 2 + (rang - rangAuMilieu) * 400,
    bas: 600,
    largeur: 374,
    hauteur: 234,
  })),
});

const dresser = () => {
  const ecrans = new Map<string, Station>();
  const chargees: string[] = [];
  const stations = {
    dresserPourLaRonde: ({ cle }: { cle: string }) => {
      const station = { plan: { position: {}, rotation: {} }, fond: 0.06, coulee: false };
      ecrans.set(cle, station as Station);
      return station;
    },
    charger: (station: Station, qualite: number) => {
      const [cle] = [...ecrans].find(([, une]) => une === station)!;
      chargees.push(`${cle} ${qualite}`);
    },
  } as unknown as Stations;
  const ronde = new Ronde(
    stations,
    CLES.map((cle) => ({ cle, sources: ['', ''] as const, ratio: 1.6 })),
  );
  return { ronde, ecrans, chargees };
};

describe('Ronde', () => {
  it('CAR-3 · projette chaque écran sur le milieu de son lien', () => {
    const { ronde, ecrans } = dresser();
    const vueAuTroisieme = vue(2);
    ronde.placer(vueAuTroisieme, CADRE, TOILE);
    const { x, z } = ronde.poseDe(vueAuTroisieme);

    const projetes = CLES.slice(0, 5).map((cle) => {
      const { position } = ecrans.get(cle)!.plan;
      const part = (position.x - x) / ((z - position.z) * CADRE.tangente * CADRE.proportion);
      return Math.round(((part + 1) / 2) * TOILE.largeur);
    });

    expect(projetes).toEqual(vueAuTroisieme.places.slice(0, 5).map(({ milieu }) => milieu));
  });

  it('CAR-3 · un écran qui s éloigne suit encore son lien', () => {
    const { ronde, ecrans } = dresser();
    ronde.placer(vue(0), CADRE, TOILE);
    ronde.placer(vue(6), CADRE, TOILE);

    expect(ecrans.get('un')!.plan.position.x).toBeLessThan(
      ecrans.get('sept')!.plan.position.x - 40,
    );
  });

  it('CAR-3 · avance l écran du milieu et tourne ses voisins vers lui', () => {
    const { ronde, ecrans } = dresser();
    ronde.placer(vue(2), CADRE, TOILE);
    const [gauche, milieu, droite] = ['deux', 'trois', 'quatre'].map(
      (cle) => ecrans.get(cle)!.plan,
    );

    expect(milieu.position.z).toBeGreaterThan(gauche.position.z);
    expect(milieu.position.z).toBeGreaterThan(droite.position.z);
    expect(gauche.rotation.y).toBeGreaterThan(0);
    expect(droite.rotation.y).toBe(-gauche.rotation.y);
  });

  it('CAR-3 · ne charge que le milieu, en grand, et deux voisins de chaque côté', () => {
    const { ronde, ecrans, chargees } = dresser();
    ronde.placer(vue(3), CADRE, TOILE);

    expect(chargees).toEqual(['deux 1', 'trois 1', 'quatre 2', 'cinq 1', 'six 1']);
    expect(ecrans.get('un')!.coulee).toBeTrue();
    expect(ecrans.get('sept')!.coulee).toBeTrue();
  });
});
