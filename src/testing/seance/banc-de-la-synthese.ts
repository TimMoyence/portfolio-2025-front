import { LOCALE_ID } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import { isObservable, of } from 'rxjs';
import type { FichierTelecharge, RapportSeance } from '../../app/core/ports/formations.port';
import { FORMATIONS_PORT } from '../../app/core/ports/formations.port';
import { CoursSyntheseComponent } from '../../app/features/cours/presentateur/bilan/cours-synthese.component';
import type { DerouleCours } from '../../cours/content/types';
import {
  buildDerouleCours,
  buildFichierTelecharge,
  createFormationsPortStub,
} from '../factories/formations/formations.factory';
import { setupTestBed } from '../setup-test-bed';

export function textes(fixture: ComponentFixture<unknown>, nom: string): readonly string[] {
  const racine = fixture.nativeElement as HTMLElement;
  return [...racine.querySelectorAll(`[data-testid='${nom}']`)].map((element) =>
    (element.textContent ?? '').trim(),
  );
}

export function ouvrirLeDetail(fixture: ComponentFixture<unknown>): void {
  (fixture.nativeElement as HTMLElement).querySelector('details')?.setAttribute('open', '');
}

export async function monterLaSynthese(
  rapport: RapportSeance | Observable<RapportSeance>,
  deroule: Observable<DerouleCours> = of(buildDerouleCours()),
  csv: Observable<FichierTelecharge> = of(buildFichierTelecharge()),
  stabilise = true,
): Promise<ComponentFixture<CoursSyntheseComponent>> {
  const port = createFormationsPortStub();
  port.lireResultats.and.returnValue(isObservable(rapport) ? rapport : of(rapport));
  port.lireDeroule.and.returnValue(deroule);
  port.telechargerRapportCsv.and.returnValue(csv);
  setupTestBed({
    imports: [CoursSyntheseComponent],
    providers: [
      { provide: FORMATIONS_PORT, useValue: port },
      { provide: LOCALE_ID, useValue: 'fr' },
    ],
  });
  const fixture = TestBed.createComponent(CoursSyntheseComponent);
  fixture.componentRef.setInput('sessionId', 'S-1');
  fixture.detectChanges();
  if (stabilise) {
    await fixture.componentInstance.quandStabilise();
  }
  fixture.detectChanges();
  return fixture;
}
