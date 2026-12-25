import { LOCALE_ID } from '@angular/core';
import { buildDuel } from '../../../testing/factories/formations/hypothese.factory';
import { poserLesEntrees } from '../../../testing/page/montage-page';
import { setupTestBed } from '../../../testing/setup-test-bed';
import { HypotheseComponent } from './en-ligne/hypotheses/hypothese/hypothese.component';

describe('PAR-1 · une hypothèse seule signale ce que fait le lecteur', () => {
  it('rien sans réponse, puis une issue et une décision', () => {
    const fixture = setupTestBed({
      imports: [HypotheseComponent],
      providers: [{ provide: LOCALE_ID, useValue: 'fr' }],
    }).createComponent(HypotheseComponent);
    const signales: string[] = [];
    fixture.componentInstance.pose.subscribe((issue) => signales.push(issue));
    fixture.componentInstance.decide.subscribe((decision) => signales.push(decision));
    const racine = poserLesEntrees(fixture, { hypothese: buildDuel() })
      .nativeElement as HTMLElement;
    const presser = (selecteur: string): void => {
      racine.querySelector<HTMLElement>(selecteur)?.click();
      fixture.detectChanges();
    };

    presser('.hypothese__valider');
    expect(signales).toEqual([]);

    presser('input');
    presser('.hypothese__valider');
    presser('.hypothese__decision button:last-child');
    expect(signales).toEqual(['dementi', 'change']);
  });
});
