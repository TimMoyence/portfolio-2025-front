import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { poserLesEntrees } from '../../../../../../testing/page/montage-page';
import { debordementADroite } from '../../../../../../testing/rendu/debordement';
import { fauxGras } from '../../../../../../testing/rendu/faux-gras';
import { setupTestBed } from '../../../../../../testing/setup-test-bed';
import { uneImage } from '../../../../../../testing/texte/deux-images';
import { textes } from '../../../../../../testing/texte/textes-dom';
import { SlideScatterComponent } from './slide-scatter.component';

const VENTES = [610, 652, 694, 736, 790, 826].map((y, rang) => ({ x: rang + 1, y }));

function monterLeNuage(
  surcharges: Readonly<Record<string, unknown>> = {},
): ComponentFixture<SlideScatterComponent> {
  setupTestBed({ http: false, imports: [SlideScatterComponent] });
  return poserLesEntrees(TestBed.createComponent(SlideScatterComponent), {
    title: 'Ventes mensuelles',
    xLabel: 'Rang du mois',
    yLabel: 'Ventes (k€)',
    xRange: [0, 7],
    yRange: [550, 900],
    points: VENTES,
    description: 'Six points alignés qui montent de 610 à 826 k€.',
    ...surcharges,
  });
}

function monter(surcharges: Readonly<Record<string, unknown>> = {}): HTMLElement {
  return monterLeNuage(surcharges).nativeElement as HTMLElement;
}

function coordonnees(element: Element | null): { x: number; y: number } {
  const style = (element as HTMLElement | null)?.style;
  return {
    x: Number.parseFloat(style?.getPropertyValue('--x') ?? ''),
    y: Number.parseFloat(style?.getPropertyValue('--y') ?? ''),
  };
}

function extremites(racine: HTMLElement): readonly number[] {
  const droite = racine.querySelector('[data-testid="slide-scatter-droite"]');
  return ['x1', 'y1', 'x2', 'y2'].map((attribut) =>
    Number.parseFloat(droite?.getAttribute(attribut) ?? ''),
  );
}

describe('SlideScatterComponent', () => {
  it('place chaque point aux pourcentages de ses deux axes', () => {
    const points = monter().querySelectorAll('[data-testid="slide-scatter-point"]');
    expect(points.length).toBe(6);
    expect(coordonnees(points[0]).x).toBeCloseTo((1 / 7) * 100, 3);
    expect(coordonnees(points[0]).y).toBeCloseTo((60 / 350) * 100, 3);
    expect(coordonnees(points[5]).y).toBeCloseTo((276 / 350) * 100, 3);
  });

  it('ne marque ni point moyen ni droite quand ils ne sont pas fournis', () => {
    const racine = monter();
    expect(racine.querySelector('[data-testid="slide-scatter-moyen"]')).toBeNull();
    expect(racine.querySelector('[data-testid="slide-scatter-droite"]')).toBeNull();
  });

  it('FIN-7 · aucun texte en Instrument Serif au-delà de 400, point moyen compris', () => {
    expect(fauxGras(monter({ meanPoint: { x: 3.5, y: 718 } }))).toEqual([]);
  });

  it('marque le point moyen G a sa place', () => {
    const racine = monter({ meanPoint: { x: 3.5, y: 718 } });
    const moyen = racine.querySelector('[data-testid="slide-scatter-moyen"]');
    expect(coordonnees(moyen).x).toBeCloseTo(50, 3);
    expect(coordonnees(moyen).y).toBeCloseTo((168 / 350) * 100, 3);
    expect(moyen?.textContent).toContain('G');
  });

  it('trace la droite d un bord a l autre du cadre quand elle y tient', () => {
    const racine = monter({
      line: { slope: 43.885714, intercept: 564.4, label: 'y = 43,89x + 564,4' },
    });
    const [x1, y1, x2, y2] = extremites(racine);
    expect(x1).toBeCloseTo(0, 3);
    expect(y1).toBeCloseTo(100 - (14.4 / 350) * 100, 2);
    expect(x2).toBeCloseTo(100, 3);
    expect(y2).toBeCloseTo(100 - (321.6 / 350) * 100, 2);
    expect(racine.textContent).toContain('y = 43,89x + 564,4');
  });

  it('decoupe la droite la ou elle sort du cadre vertical', () => {
    const racine = monter({ line: { slope: 100, intercept: 500 } });
    const [x1, y1, x2, y2] = extremites(racine);
    expect(x1).toBeCloseTo((0.5 / 7) * 100, 3);
    expect(y1).toBeCloseTo(100, 3);
    expect(x2).toBeCloseTo((4 / 7) * 100, 3);
    expect(y2).toBeCloseTo(0, 3);
  });

  it('ne trace rien quand la droite passe entierement hors du cadre', () => {
    const racine = monter({ line: { slope: 0, intercept: 1000 } });
    expect(racine.querySelector('[data-testid="slide-scatter-droite"]')).toBeNull();
  });

  it('gradue les deux axes avec des nombres a la francaise', () => {
    const racine = monter();
    const abscisses = textes(racine, '[data-testid="slide-scatter-graduation-x"]');
    const ordonnees = textes(racine, '[data-testid="slide-scatter-graduation-y"]');
    expect(abscisses[0]).toBe('0');
    expect(abscisses.at(-1)).toBe('7');
    expect(ordonnees[0]).toBe('550');
    expect(ordonnees.at(-1)).toBe('900');
    expect(racine.textContent).toContain('Rang du mois');
    expect(racine.textContent).toContain('Ventes (k€)');
  });

  it('DES-1 · le quadrillage tombe sur les graduations des deux axes', () => {
    const racine = monter({ xRange: [0, 8], yRange: [4, 20], points: [{ x: 2, y: 9 }] });
    const pas = (axe: 'x' | 'y'): number =>
      100 / (textes(racine, `[data-testid="slide-scatter-graduation-${axe}"]`).length - 1);
    const aire = racine.querySelector('.slide-scatter__area');
    const [enLargeur, enHauteur] = getComputedStyle(aire ?? racine)
      .backgroundSize.split(' ')
      .map((taille) => Number.parseFloat(taille));

    expect(enLargeur).toBeCloseTo(pas('x'), 1);
    expect(enHauteur).toBeCloseTo(pas('y'), 1);
  });

  it('QP-18 · garde la dernière graduation des abscisses dans son axe, sans la laisser déborder à droite', () => {
    const racine = monter({ xRange: [0, 2000], points: [{ x: 1000, y: 700 }] });
    expect(
      debordementADroite(
        racine,
        '[data-testid="slide-scatter-graduation-x"]',
        '.slide-scatter__x-axis',
      ),
    ).toBe(0);
  });

  it('QP-18 · garde dans le tracé l étiquette d un point posé sur la borne droite', async () => {
    const fixture = monterLeNuage({
      points: [...VENTES, { x: 7, y: 860, label: 'Décembre, prévision du budget' }],
    });
    await uneImage();
    fixture.detectChanges();
    expect(
      debordementADroite(
        fixture.nativeElement as HTMLElement,
        '.slide-scatter__point-label',
        '.slide-scatter__plot',
      ),
    ).toBe(0);
  });

  it('decrit le nuage aux lecteurs d ecran', () => {
    const racine = monter();
    const nuage = racine.querySelector('[role="img"]');
    const description = racine.querySelector('[data-testid="slide-scatter-description"]');
    expect(description?.textContent).toContain('Six points alignés');
    expect(nuage?.getAttribute('aria-describedby')).toBe(description?.id ?? 'absent');
  });

  it('donne les coordonnees en tableau, avec la lecture et la source', () => {
    const racine = monter({
      reading: 'Les ventes gagnent environ 44 k€ par mois.',
      source: 'Atelier Rivage (données fictives).',
    });
    const lignes = racine.querySelectorAll('.slide-scatter__data tbody tr');
    expect(lignes.length).toBe(6);
    expect(lignes[4].textContent).toContain('790');
    expect(racine.querySelector('.slide-scatter__reading')?.textContent).toContain('44 k€');
    expect(racine.querySelector('.slide-scatter__source')?.textContent).toContain('Atelier Rivage');
  });
});
