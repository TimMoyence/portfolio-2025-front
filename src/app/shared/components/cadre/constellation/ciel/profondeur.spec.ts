import {
  demiCoteDeLAstre,
  eclatDeLAstre,
  nombreDAstres,
  placerLAstre,
  pousserParLElan,
  regardPose,
  semer,
  suivreLeRegard,
  type Astre,
  type Regard,
} from './profondeur';

const LARGEUR = 1280;
const HAUTEUR = 800;
const IMAGE = 1 / 60;

const astre = (profondeur: number): Astre => ({
  x: 0.5,
  y: 0.5,
  profondeur,
  opacite: 0.6,
  phase: 1,
  cadence: 1,
  accent: false,
});
const LOINTAINE = astre(0.05);
const PROCHE = astre(0.95);

const place = (etoile: Astre, regard: Readonly<Regard>) =>
  placerLAstre(etoile, regard, 0, LARGEUR, HAUTEUR);

const suivre = (regard: Regard, but: Partial<Regard>, images: number, reduit = false): Regard => {
  for (let image = 0; image < images; image++) {
    suivreLeRegard(regard, { x: 0, y: 0, defile: 0, ...but }, IMAGE, reduit);
  }
  return regard;
};

describe('NUI-1 · un champ d étoiles à plusieurs profondeurs', () => {
  it('NUI-1 · pointeur déplacé de 400 px : une étoile proche glisse plus qu une lointaine', () => {
    const regard = suivre(regardPose(0), { x: 400 / LARGEUR }, 120);
    const glisse = (etoile: Astre) =>
      Math.abs(place(etoile, regard).x - place(etoile, regardPose(0)).x);

    expect(glisse(LOINTAINE)).toBeGreaterThan(0);
    expect(glisse(PROCHE)).toBeGreaterThan(2 * glisse(LOINTAINE));
  });

  it('NUI-1 · défilement : une étoile proche monte plus qu une lointaine', () => {
    const monte = (etoile: Astre) =>
      place(etoile, regardPose(0)).y - place(etoile, regardPose(600)).y;

    expect(monte(LOINTAINE)).toBeGreaterThan(0);
    expect(monte(PROCHE)).toBeGreaterThan(2 * monte(LOINTAINE));
  });

  it('NUI-1 · défilement de 600 px : la course commence à la première image, sans l épuiser ; moins de 1 px après 1,5 s', () => {
    const arrivee = place(PROCHE, regardPose(600)).y;
    const course = place(PROCHE, regardPose(0)).y - arrivee;
    const regard = suivre(regardPose(0), { defile: 600 }, 1);
    const apresUneImage = place(PROCHE, regard).y - arrivee;

    expect(apresUneImage).toBeLessThan(course);
    expect(apresUneImage).toBeGreaterThan(course / 2);
    suivre(regard, { defile: 600 }, 89);
    expect(Math.abs(place(PROCHE, regard).y - arrivee)).toBeLessThan(1);
  });

  it('NUI-1 · page ouverte à 600 px de défilement : les étoiles sont en place dès la première image', () => {
    const regard = regardPose(600);
    const depart = place(PROCHE, regard);

    expect(regard.defile).toBe(600);
    expect(place(PROCHE, suivre(regard, { defile: 600 }, 30))).toEqual(depart);
  });

  it('NUI-1 · sous « réduire » : ni parallaxe, ni inertie, ni scintillement', () => {
    const regard = suivre(regardPose(0), { x: 0.4, y: 0.4, defile: 600 }, 60, true);
    const eclats = [0, 0.4, 1.1].map((temps) => eclatDeLAstre(PROCHE, temps, true));

    expect(place(PROCHE, regard)).toEqual(place(PROCHE, regardPose(0)));
    expect(new Set(eclats).size).toBe(1);
    expect(eclatDeLAstre(PROCHE, 0.4, false)).not.toBe(eclatDeLAstre(PROCHE, 1.1, false));
  });

  it('NUI-1 · une étoile change de bord hors de l écran, halo compris', () => {
    const dehors = ({ x, y }: { x: number; y: number }, halo: number) =>
      x <= -halo || x >= LARGEUR + halo || y <= -halo || y >= HAUTEUR + halo;
    let sauts = 0;
    for (const profondeur of [0, 0.5, 0.8, 1]) {
      const etoile = astre(profondeur);
      const halo = demiCoteDeLAstre(etoile);
      let avant = place(etoile, regardPose(0));
      for (let defile = 20; defile < 20_000; defile += 20) {
        const apres = place(etoile, regardPose(defile));
        if (Math.abs(apres.y - avant.y) > HAUTEUR / 2) {
          sauts += 1;
          expect(dehors(apres, halo)).withContext(`arrivée à ${defile}`).toBeTrue();
          expect(avant.y)
            .withContext(`départ à ${defile}`)
            .toBeLessThan(5 - halo);
        }
        avant = apres;
      }
    }
    expect(sauts).toBeGreaterThan(3);
  });

  it('NUI-5 · 620 étoiles au plus, moins sur un petit écran', () => {
    expect(nombreDAstres(1920, 1080)).toBe(620);
    expect(nombreDAstres(3840, 2160)).toBe(620);
    expect(nombreDAstres(375, 812)).toBeLessThan(200);
    expect(semer(nombreDAstres(375, 812), () => 0.5).length).toBe(nombreDAstres(375, 812));
  });
});

describe('VOL-1 · le vol écarte les étoiles du centre', () => {
  const pousser = (etoile: Astre, elan: number) =>
    pousserParLElan({ x: 900, y: 500 }, etoile, elan, LARGEUR, HAUTEUR);

  it('VOL-1 · sans élan, rien ne bouge ; en vol, une étoile proche s écarte plus', () => {
    expect(pousser(PROCHE, 0)).toEqual({ x: 900, y: 500 });
    expect(pousser(LOINTAINE, 1).x).toBeGreaterThan(900);
    expect(pousser(PROCHE, 1).x).toBeGreaterThan(pousser(LOINTAINE, 1).x);
    expect(pousser(PROCHE, 1).y).toBeGreaterThan(pousser(LOINTAINE, 1).y);
  });
});
