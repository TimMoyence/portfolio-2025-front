import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { relireAuRetourDuLecteur } from './au-retour-du-lecteur';

let lectures = 0;

@Component({ standalone: true, template: '' })
class PageRelueComponent {
  constructor() {
    relireAuRetourDuLecteur(
      (cle) => cle === 'suivie',
      () => (lectures += 1),
    );
  }
}

describe('relire au retour du lecteur', () => {
  const stockage = (key: string | null): Event => new StorageEvent('storage', { key });
  const retour = (persisted: boolean): Event => new PageTransitionEvent('pageshow', { persisted });

  for (const [cas, evenement, attendues] of [
    ['clé suivie changée dans un autre onglet', stockage('suivie'), 2],
    ['stockage vidé dans un autre onglet', stockage(null), 2],
    ['autre clé', stockage('voisine'), 1],
    ['page rendue par le cache', retour(true), 2],
    ['page chargée', retour(false), 1],
  ] as const) {
    it(`${cas} → ${attendues} lecture(s), plus aucune une fois la page quittée`, () => {
      lectures = 0;
      const fixture = TestBed.createComponent(PageRelueComponent);
      fixture.detectChanges();
      window.dispatchEvent(evenement);
      expect(lectures).toBe(attendues);

      fixture.destroy();
      window.dispatchEvent(stockage('suivie'));
      expect(lectures).toBe(attendues);
    });
  }
});
