import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { FormationEnLigneComponent } from '../../app/features/formations/en-ligne/page/formation-en-ligne.component';
import type { PlateformeDeRendu } from '../environnement/plateforme';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';
import { attendreQue, REPONSE_VALIDE } from './atelier-monte';

export interface EtapesMontees {
  readonly page: HTMLElement;
  readonly etapes: () => readonly HTMLElement[];
  readonly affichees: () => readonly number[];
  readonly etape: () => HTMLElement;
  readonly repere: () => string;
  readonly liens: () => readonly string[];
  readonly suivre: (libelle: string) => Promise<void>;
  readonly aller: (adresse: string) => Promise<void>;
  readonly reculer: () => Promise<void>;
  readonly adresse: () => string;
  readonly valider: () => Promise<void>;
  readonly ecrire: () => void;
  readonly corriger: () => Promise<void>;
}

const NUMERO = /^\d+$/;

function preparer(plateforme: PlateformeDeRendu): void {
  setupTestBed({
    router: true,
    imports: [FormationEnLigneComponent],
    providers: [
      provideLocationMocks(),
      { provide: PLATFORM_ID, useValue: plateforme },
      { provide: LOCALE_ID, useValue: 'fr' },
      { provide: ATELIER_PORT, useFactory: createAtelierPortStub },
    ],
  });
}

function lire(fixture: ComponentFixture<FormationEnLigneComponent>): EtapesMontees {
  const page = fixture.nativeElement as HTMLElement;
  const etapes = (): readonly HTMLElement[] => [
    ...page.querySelectorAll<HTMLElement>('[data-etape]'),
  ];
  const affichees = (): readonly number[] =>
    etapes()
      .filter(({ hidden }) => !hidden)
      .map(({ dataset }) => (NUMERO.test(dataset['etape'] ?? '') ? Number(dataset['etape']) : 0));
  const etape = (): HTMLElement =>
    etapes().find(({ hidden }) => !hidden) ?? document.createElement('section');
  const liensVisibles = (): readonly HTMLAnchorElement[] =>
    [...page.querySelectorAll<HTMLAnchorElement>('a[href*="#etape-"]')].filter(
      (lien) => lien.closest('[hidden], ol') === null,
    );
  const reposer = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
    await new Promise((resoudre) => setTimeout(resoudre));
    fixture.detectChanges();
  };
  const ecrire = (): void => {
    const zone = etape().querySelector('textarea');
    if (zone !== null) {
      zone.value = REPONSE_VALIDE;
      zone.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
  };
  return {
    page,
    ecrire,
    etapes,
    affichees,
    etape,
    repere: () => texteDe(page.querySelector('.repere summary')),
    liens: () => liensVisibles().map(texteDe),
    suivre: async (libelle) => {
      const lien = [
        ...liensVisibles(),
        ...page.querySelectorAll<HTMLAnchorElement>('.repere ol a'),
      ].find((candidat) => texteDe(candidat) === libelle);
      expect(lien).withContext(`lien « ${libelle} »`).toBeDefined();
      lien?.click();
      await reposer();
    },
    aller: async (adresse) => {
      await TestBed.inject(Router).navigateByUrl(adresse);
      await reposer();
    },
    reculer: async () => {
      TestBed.inject(Location).back();
      await reposer();
    },
    adresse: () => TestBed.inject(Location).path(true),
    valider: async () => {
      etape().querySelector<HTMLInputElement>('.hypothese input[type="radio"]')?.click();
      etape().querySelector<HTMLButtonElement>('.hypothese__valider')?.click();
      await reposer();
    },
    corriger: async () => {
      ecrire();
      const bouton = etape().querySelector<HTMLButtonElement>('button[type="submit"]');
      await attendreQue(fixture, () => bouton?.disabled === false);
      bouton?.click();
      await attendreQue(fixture, () => etape().querySelector('.avis__critere') !== null);
    },
  };
}

export async function etapesMontees(
  slug: SlugDeFormation,
  adresse = '/',
  plateforme: PlateformeDeRendu = 'browser',
): Promise<EtapesMontees> {
  preparer(plateforme);
  TestBed.inject(Router).initialNavigation();
  await TestBed.inject(Router).navigateByUrl(adresse);
  const fixture = TestBed.createComponent(FormationEnLigneComponent);
  document.body.append(fixture.nativeElement as HTMLElement);
  poserLesEntrees(fixture, { slug });
  await fixture.whenStable();
  fixture.detectChanges();
  return lire(fixture);
}
