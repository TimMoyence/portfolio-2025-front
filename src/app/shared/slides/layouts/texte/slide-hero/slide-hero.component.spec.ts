import { TestBed } from '@angular/core/testing';
import { fauxGras } from '../../../../../../testing/rendu/faux-gras';
import { SlideHeroComponent } from './slide-hero.component';

function rendre(entrees: Readonly<Record<string, unknown>> = {}): HTMLElement {
  const fixture = TestBed.createComponent(SlideHeroComponent);
  for (const [nom, valeur] of Object.entries({
    title: 'Lire un chiffre',
    subtitle: 'Contrôler avant de décider',
    bgImage: '/assets/images/offer/strategy-illustration.webp',
    bgImageAlt: 'Espace de travail moderne',
    ...entrees,
  })) {
    fixture.componentRef.setInput(nom, valeur);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const imageDe = (racine: HTMLElement): HTMLImageElement | null =>
  racine.querySelector('.slide-hero__bg img');

describe('SlideHeroComponent', () => {
  it('FIN-7 · aucun texte en Instrument Serif au-delà de 400', () => {
    expect(fauxGras(rendre())).toEqual([]);
  });

  it('rend le titre principal', () => {
    expect(rendre().querySelector('h1')?.textContent).toContain('Lire un chiffre');
  });

  it('rend le sous-titre', () => {
    expect(rendre().querySelector('.slide-hero__subtitle')?.textContent).toContain(
      'Contrôler avant de décider',
    );
  });

  it("applique l'image en background", () => {
    const img = imageDe(rendre());

    expect(img?.getAttribute('src')).toBe('/assets/images/offer/strategy-illustration.webp');
    expect(img?.getAttribute('alt')).toBe('Espace de travail moderne');
  });

  for (const [cas, priority, attendu] of [
    ["differe le chargement de l'image hors du premier ecran", false, ['lazy', null]],
    ["charge l'image en priorite quand le hero ouvre la page", true, ['eager', 'high']],
  ] as const) {
    it(cas, () => {
      const img = imageDe(rendre({ priority }));

      expect(['loading', 'fetchpriority'].map((nom) => img?.getAttribute(nom))).toEqual([
        ...attendu,
      ]);
    });
  }
});
