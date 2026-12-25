import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { ATELIER_PORT, type AtelierPort } from '../../app/core/ports/atelier.port';
import { FormationEnLigneComponent } from '../../app/features/formations/en-ligne/page/formation-en-ligne.component';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';
import { setupTestBed } from '../setup-test-bed';
import { poserLesEntrees } from '../page/montage-page';
import { attendreQue } from './atelier-monte';

export interface FormationAvecSonPort {
  readonly page: HTMLElement;
  readonly port: jasmine.SpyObj<AtelierPort>;
  readonly jusqua: (condition: () => boolean) => Promise<void>;
  readonly ouvrirLEtape: (numero: number) => Promise<void>;
}

export function formationAvecSonPort(
  slug: SlugDeFormation,
  locale: 'fr' | 'en' = 'fr',
): FormationAvecSonPort {
  const port = createAtelierPortStub();
  const fixture = setupTestBed({
    router: true,
    imports: [FormationEnLigneComponent],
    providers: [
      { provide: LOCALE_ID, useValue: locale },
      { provide: ATELIER_PORT, useValue: port },
    ],
  }).createComponent(FormationEnLigneComponent);
  const page = poserLesEntrees(fixture, { slug }).nativeElement as HTMLElement;
  const jusqua = (condition: () => boolean): Promise<void> => attendreQue(fixture, condition);
  return {
    page,
    port,
    jusqua,
    ouvrirLEtape: async (numero) => {
      await TestBed.inject(Router).navigateByUrl(`/#etape-${numero}`);
      await jusqua(
        () => page.querySelector<HTMLElement>(`[data-etape="${numero}"]`)?.hidden === false,
      );
    },
  };
}

export const formationMontee = (slug: SlugDeFormation, locale: 'fr' | 'en' = 'fr'): HTMLElement =>
  formationAvecSonPort(slug, locale).page;
