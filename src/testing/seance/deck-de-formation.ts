import type { Type } from '@angular/core';
import { PRESENTATION_PORT } from '../../app/core/ports/presentation.port';
import { SlideDeckService } from '../../app/shared/slides';
import { createPresentationPortStub } from '../factories/formations/presentation.factory';
import { montagePage } from '../page/montage-page';

export function montageDeckDeFormation<T>(composant: Type<T>): () => HTMLElement {
  const page = montagePage(composant, {
    providers: [
      SlideDeckService,
      { provide: PRESENTATION_PORT, useValue: createPresentationPortStub() },
    ],
  });
  return () => page().nativeElement as HTMLElement;
}
