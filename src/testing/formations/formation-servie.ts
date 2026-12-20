import { LOCALE_ID } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app/app.routes';
import { ATELIER_PORT } from '../../app/core/ports/atelier.port';
import { setupTestBed } from '../setup-test-bed';
import { createAtelierPortStub } from '../factories/formations/atelier.factory';

export async function formationsServies(): Promise<(slug: string) => Promise<HTMLElement>> {
  setupTestBed({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      { provide: LOCALE_ID, useValue: 'fr' },
      { provide: ATELIER_PORT, useFactory: createAtelierPortStub },
    ],
  });
  const harnais = await RouterTestingHarness.create();
  return async (slug) => {
    await harnais.navigateByUrl(`/formations/${slug}`);
    harnais.detectChanges();
    return harnais.routeNativeElement as HTMLElement;
  };
}

export const formationServie = async (slug: string): Promise<HTMLElement> =>
  (await formationsServies())(slug);
