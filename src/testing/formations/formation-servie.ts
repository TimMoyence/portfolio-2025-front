import { LOCALE_ID } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app/app.routes';
import { PRESENTATION_PORT } from '../../app/core/ports/presentation.port';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { setupTestBed } from '../setup-test-bed';
import { createAtelierPortStub } from './atelier.factory';

export async function formationServie(slug: string): Promise<HTMLElement> {
  setupTestBed({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      { provide: LOCALE_ID, useValue: 'fr' },
      { provide: ATELIER_PORT, useFactory: createAtelierPortStub },
      { provide: PRESENTATION_PORT, useValue: {} },
    ],
  });
  const harnais = await RouterTestingHarness.create();
  await harnais.navigateByUrl(`/formations/${slug}`);
  harnais.detectChanges();
  return harnais.routeNativeElement as HTMLElement;
}
