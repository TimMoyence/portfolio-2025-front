import { LOCALE_ID } from '@angular/core';
import type { SlugDeFormation } from '../../app/core/config/formations-en-ligne';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { FormationEnLigneComponent } from '../../app/features/formations/en-ligne/formation-en-ligne.component';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';
import { setupTestBed } from '../setup-test-bed';
import { poserLesEntrees } from '../page/montage-page';

export function formationMontee(slug: SlugDeFormation, locale: 'fr' | 'en' = 'fr'): HTMLElement {
  const fixture = setupTestBed({
    router: true,
    imports: [FormationEnLigneComponent],
    providers: [
      { provide: LOCALE_ID, useValue: locale },
      { provide: ATELIER_PORT, useFactory: createAtelierPortStub },
    ],
  }).createComponent(FormationEnLigneComponent);
  return poserLesEntrees(fixture, { slug }).nativeElement as HTMLElement;
}
