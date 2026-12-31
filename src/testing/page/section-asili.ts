import type { Provider, Type } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { monterSurPlateforme, type PlateformeDeRendu } from '../environnement/plateforme';

export type EntreesDeSection = Readonly<Record<string, unknown>>;

export type MonteurDeSection<T> = (
  plateforme?: PlateformeDeRendu,
  entrees?: EntreesDeSection,
  providers?: readonly Provider[],
) => ComponentFixture<T>;

export function decrireSectionAsili<T>(
  composant: Type<T>,
  entreesParDefaut: EntreesDeSection = {},
): MonteurDeSection<T> {
  const monter: MonteurDeSection<T> = (plateforme = 'browser', entrees = {}, providers = []) => {
    const fixture = monterSurPlateforme(composant, plateforme, providers);
    for (const [nom, valeur] of Object.entries({ ...entreesParDefaut, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    return fixture;
  };

  it('se cree', () => {
    const fixture = monter();
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  return monter;
}

export function decrireRenduServeur<T>(
  monter: MonteurDeSection<T>,
  verifier: (hote: HTMLElement) => void,
  entrees: EntreesDeSection = {},
): void {
  it('reste rendu cote serveur', () => {
    const fixture = monter('server', entrees);
    fixture.detectChanges();
    const hote = fixture.nativeElement as HTMLElement;
    expect(hote.children.length).withContext('le rendu serveur est vide').toBeGreaterThan(0);
    verifier(hote);
  });
}
