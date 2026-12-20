import { afterNextRender, type ElementRef, type Signal, type WritableSignal } from '@angular/core';

export function reprendreLaSaisieDejaPresente(
  champ: Signal<ElementRef<HTMLInputElement | HTMLTextAreaElement>>,
  saisie: WritableSignal<string>,
): void {
  afterNextRender({ read: () => saisie.set(champ().nativeElement.value) });
}
