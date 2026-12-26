import { TestBed } from '@angular/core/testing';
import { VuesDuProjetComponent } from './vues-du-projet.component';

const rendre = (slug: string): HTMLElement => {
  const fixture = TestBed.createComponent(VuesDuProjetComponent);
  fixture.componentRef.setInput('slug', slug);
  fixture.detectChanges();
  return fixture.nativeElement;
};

describe('FIC-1 · la section « À l’intérieur »', () => {
  it('FIC-1 · un projet sans vue n affiche aucune section', () => {
    expect(rendre('slide-shot').querySelector('.vues')).toBeNull();
  });

  it('FIC-1 · AtlanticBike : un écran puis deux téléphones, la plus grande image en secours', () => {
    const images = [...rendre('atlanticbike').querySelectorAll('img')];

    expect(images.map((image) => image.closest('figure')?.classList.contains('ecran'))).toEqual([
      true,
      false,
      false,
    ]);
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      '/assets/images/projects/sites/atlanticbike-vues/flotte/2304.webp',
      '/assets/images/projects/sites/atlanticbike-vues/reserver/800.webp',
      '/assets/images/projects/sites/atlanticbike-vues/atelier/800.webp',
    ]);
  });
});
