import { LOCALE_ID } from '@angular/core';
import { buildDuel } from '../../../testing/factories/formations/hypothese.factory';
import { poserLesEntrees } from '../../../testing/page/montage-page';
import { setupTestBed } from '../../../testing/setup-test-bed';
import { HypotheseComponent } from './en-ligne/hypotheses/hypothese/hypothese.component';
import { issueDeLHypothese } from './en-ligne/hypotheses/issue-d-une-hypothese';

describe('PAR-1 · une hypothèse seule signale ce que fait le lecteur', () => {
  it('rien sans réponse, puis une issue et une décision', () => {
    const fixture = setupTestBed({
      imports: [HypotheseComponent],
      providers: [{ provide: LOCALE_ID, useValue: 'fr' }],
    }).createComponent(HypotheseComponent);
    const signales: string[] = [];
    fixture.componentInstance.pose.subscribe((reponse) => {
      signales.push(issueDeLHypothese(buildDuel(), reponse));
      fixture.componentRef.setInput('passage', { reponse, essais: [] });
    });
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
