import { LOCALE_ID } from '@angular/core';
import { FormationEnLigneComponent } from '../../app/features/formations/en-ligne/page/formation-en-ligne.component';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe, textes } from '../texte/textes-dom';

export interface ChiffresMontes {
  readonly saisir: (impressions: string, clics: string, position: string) => void;
  readonly choisir: (rang: number) => void;
  readonly valeurs: () => readonly string[];
  readonly resultat: () => Element | null;
  readonly taux: () => string;
  readonly refus: () => string;
  readonly diagnostics: () => readonly string[];
  readonly choisis: () => number;
  readonly conseil: () => string;
  readonly rouvrir: () => ChiffresMontes;
}

function lireLesChiffres(fixture: ComponentFixture<FormationEnLigneComponent>): ChiffresMontes {
  const page = poserLesEntrees(fixture, { slug: 'audit-seo-diy' }).nativeElement as HTMLElement;
  const zone = page.querySelector<HTMLElement>('app-vos-chiffres') ?? document.createElement('div');
  const champs = (): HTMLInputElement[] => [
    ...zone.querySelectorAll<HTMLInputElement>('.chiffres__champ input'),
  ];
  const choix = (): HTMLInputElement[] => [
    ...zone.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ];
  return {
    saisir: (...valeurs) => {
      expect(champs().length).toBe(3);
      champs().forEach((champ, rang) => {
        champ.value = valeurs[rang];
        champ.dispatchEvent(new Event('input', { bubbles: true }));
      });
      zone.querySelector<HTMLButtonElement>('button')?.click();
      fixture.detectChanges();
    },
    choisir: (rang) => {
      choix()[rang]?.click();
      fixture.detectChanges();
    },
    valeurs: () => champs().map(({ value }) => value),
    resultat: () => zone.querySelector('.chiffres__resultat'),
    taux: () => texteDe(zone.querySelector('.chiffres__taux')),
    refus: () => texteDe(zone.querySelector('[role="alert"]')),
    diagnostics: () => textes(zone, '.chiffres__diagnostic'),
    choisis: () => choix().filter(({ checked }) => checked).length,
    conseil: () => texteDe(zone.querySelector('.chiffres__conseil')),
    rouvrir: () => lireLesChiffres(TestBed.createComponent(FormationEnLigneComponent)),
  };
}

export function chiffresMontes(): ChiffresMontes {
  return lireLesChiffres(
    setupTestBed({
      router: true,
      imports: [FormationEnLigneComponent],
      providers: [
        { provide: LOCALE_ID, useValue: 'fr' },
        { provide: ATELIER_PORT, useFactory: createAtelierPortStub },
      ],
    }).createComponent(FormationEnLigneComponent),
  );
}
