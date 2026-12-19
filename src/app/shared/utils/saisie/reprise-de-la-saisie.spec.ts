import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { saisieDejaPresente } from '../../../../testing/dom/saisie-deja-presente';
import { reprendreLaSaisieDejaPresente } from './reprise-de-la-saisie';

@Component({
  selector: 'app-hote-de-saisie',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<input #champ />',
})
class HoteDeSaisieComponent {
  readonly saisie = signal('');
  readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  constructor() {
    reprendreLaSaisieDejaPresente(this.champ, this.saisie);
  }
}

describe('reprendreLaSaisieDejaPresente', () => {
  const saisieReprise = async (): Promise<string> => {
    const hote = TestBed.createComponent(HoteDeSaisieComponent);
    hote.detectChanges();
    await hote.whenStable();
    return hote.componentInstance.saisie();
  };

  it('reprend le texte déjà présent, espaces compris', async () => {
    saisieDejaPresente('input', '  déjà écrit ');

    expect(await saisieReprise()).toBe('  déjà écrit ');
  });

  it('laisse une saisie vide quand le champ est vide', async () => {
    expect(await saisieReprise()).toBe('');
  });
});
