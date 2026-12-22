import { LOCALE_ID } from '@angular/core';
import { buildDuel } from '../../../testing/factories/formations/pari.factory';
import { poserLesEntrees } from '../../../testing/page/montage-page';
import { setupTestBed } from '../../../testing/setup-test-bed';
import { PariComponent } from './en-ligne/paris/pari/pari.component';

describe('PAR-1 · un pari seul signale ce que fait le lecteur', () => {
  it('rien sans réponse, puis une issue et une décision', () => {
    const fixture = setupTestBed({
      imports: [PariComponent],
      providers: [{ provide: LOCALE_ID, useValue: 'fr' }],
    }).createComponent(PariComponent);
    const signales: string[] = [];
    fixture.componentInstance.pose.subscribe((issue) => signales.push(issue));
    fixture.componentInstance.decide.subscribe((decision) => signales.push(decision));
    const racine = poserLesEntrees(fixture, { pari: buildDuel() }).nativeElement as HTMLElement;
    const presser = (selecteur: string): void => {
      racine.querySelector<HTMLElement>(selecteur)?.click();
      fixture.detectChanges();
    };

    presser('.pari__parier');
    expect(signales).toEqual([]);

    presser('input');
    presser('.pari__parier');
    presser('.pari__decision button:last-child');
    expect(signales).toEqual(['dementi', 'change']);
  });
});
