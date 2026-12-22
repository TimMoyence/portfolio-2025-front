import { LOCALE_ID } from '@angular/core';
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
  return { page, port, jusqua: (condition) => attendreQue(fixture, condition) };
}

export const formationMontee = (slug: SlugDeFormation, locale: 'fr' | 'en' = 'fr'): HTMLElement =>
  formationAvecSonPort(slug, locale).page;
