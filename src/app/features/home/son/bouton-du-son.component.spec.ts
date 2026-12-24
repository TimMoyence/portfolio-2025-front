import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BoutonDuSonComponent } from './bouton-du-son.component';

describe('SON-1 · le bouton du son', () => {
  let fixture: ComponentFixture<BoutonDuSonComponent>;

  const bouton = (): HTMLButtonElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector('button');

  beforeEach(() => {
    fixture = TestBed.createComponent(BoutonDuSonComponent);
    fixture.autoDetectChanges();
  });

  it('SON-1 · dit l action à venir, à chaque appui', () => {
    const noms = [0, 1, 2].map(() => {
      const nom = bouton()?.getAttribute('aria-label');
      bouton()?.click();
      fixture.detectChanges();
      return nom;
    });

    expect(noms).toEqual(['Activer le son', 'Couper le son', 'Activer le son']);
  });
});
