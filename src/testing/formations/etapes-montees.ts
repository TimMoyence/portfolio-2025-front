import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';
import { etapesDe } from '../../app/features/formations/en-ligne/etapes/etapes';
import { FormationEnLigneComponent } from '../../app/features/formations/en-ligne/page/formation-en-ligne.component';
import { presserLeBouton } from './presser-le-bouton';
import type { PlateformeDeRendu } from '../environnement/plateforme';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';
import { attendreQue, ecrireLaReponse } from './atelier-monte';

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
  readonly ecrire: (rang?: number) => void;
  readonly corriger: (rang?: number) => Promise<void>;
  readonly presser: (libelle: string) => Promise<void>;
  readonly reposer: () => Promise<void>;
}

const NUMERO = /^\d+$/;

function preparer(plateforme: PlateformeDeRendu, langue: 'fr' | 'en'): void {
  setupTestBed({
    router: true,
    imports: [FormationEnLigneComponent],
    providers: [
      provideLocationMocks(),
      { provide: PLATFORM_ID, useValue: plateforme },
      { provide: LOCALE_ID, useValue: langue },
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
  const atelier = (rang: number): HTMLElement | undefined =>
    etape().querySelectorAll<HTMLElement>('app-atelier')[rang];
  const ecrire = (rang = 0): void => {
    ecrireLaReponse(atelier(rang));
    fixture.detectChanges();
  };
  return {
    page,
    ecrire,
    reposer,
    presser: async (libelle) => {
      presserLeBouton(etape(), libelle);
      await reposer();
    },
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
    corriger: async (rang = 0) => {
      ecrire(rang);
      const bouton = atelier(rang)?.querySelector<HTMLButtonElement>('button[type="submit"]');
      await attendreQue(fixture, () => bouton?.disabled === false);
      bouton?.click();
      await attendreQue(fixture, () => atelier(rang)?.querySelector('.avis__critere') != null);
    },
  };
}

export async function etapesMontees(
  slug: SlugDeFormation,
  adresse = '/',
  plateforme: PlateformeDeRendu = 'browser',
  langue: 'fr' | 'en' = 'fr',
): Promise<EtapesMontees> {
  preparer(plateforme, langue);
  TestBed.inject(Router).initialNavigation();
  await TestBed.inject(Router).navigateByUrl(adresse);
  const fixture = TestBed.createComponent(FormationEnLigneComponent);
  document.body.append(fixture.nativeElement as HTMLElement);
  poserLesEntrees(fixture, { slug });
  await fixture.whenStable();
  fixture.detectChanges();
  return lire(fixture);
}

const adresseDeLAtelier = (slug: SlugDeFormation): string =>
  `/#etape-${etapesDe(CONTENUS[slug]).findIndex(({ genre }) => genre === 'atelier') + 1}`;

export async function atelierCorrige(slug: SlugDeFormation): Promise<EtapesMontees> {
  const montees = await etapesMontees(slug, adresseDeLAtelier(slug));
  await montees.corriger();
  return montees;
}

export async function secondAtelierEfface(slug: SlugDeFormation): Promise<EtapesMontees> {
  const montees = await atelierCorrige(slug);
  montees.ecrire(1);
  localStorage.clear();
  window.dispatchEvent(new StorageEvent('storage', { key: null }));
  await montees.reposer();
  return montees;
}

export async function etapesRouvertes(
  slug: SlugDeFormation,
  adresse = '/',
  langue: 'fr' | 'en' = 'fr',
): Promise<EtapesMontees> {
  document.querySelectorAll('.formation').forEach((page) => page.parentElement?.remove());
  TestBed.resetTestingModule();
  return etapesMontees(slug, adresse, 'browser', langue);
}
