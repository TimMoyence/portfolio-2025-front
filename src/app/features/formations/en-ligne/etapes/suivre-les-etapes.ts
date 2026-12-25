import { isPlatformBrowser, Location, ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  PLATFORM_ID,
  type Signal,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { etapeDuFragment, etapeNommee, fragmentDeLEtape } from './etapes';

function champDejaRempli(hote: HTMLElement): HTMLElement | undefined {
  return [
    ...hote.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      '[data-etape] :is(input, textarea)',
    ),
  ].find(
    (champ) =>
      champ.value !== champ.defaultValue ||
      ('checked' in champ && champ.checked !== champ.defaultChecked),
  );
}

export function suivreLesEtapes(total: Signal<number>): Signal<number | null> {
  const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const adresse = inject(Location);
  const defilement = inject(ViewportScroller);
  const injecteur = inject(Injector);
  const fragment = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  const courante = linkedSignal<{ fragment: string | null; total: number }, number>({
    source: () => ({ fragment: fragment(), total: total() }),
    computation: (source, avant) =>
      etapeDuFragment(source.fragment, source.total) ?? avant?.value ?? 1,
  });
  const affichee = signal<number | null>(null);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return affichee.asReadonly();
  }

  const remonter = (): void => {
    setTimeout(() => defilement.scrollToPosition([0, 0]));
  };

  const reprendreLaSaisie = (): HTMLElement | undefined => {
    const champ = etapeNommee(fragment(), total()) === null ? champDejaRempli(hote) : undefined;
    const numero = Number(champ?.closest<HTMLElement>('[data-etape]')?.dataset['etape']);
    if (champ === undefined || Number.isNaN(numero)) {
      return undefined;
    }
    courante.set(numero);
    adresse.replaceState(`${adresse.path()}#${fragmentDeLEtape(numero)}`, '', adresse.getState());
    return champ;
  };

  afterNextRender(() => {
    const champ = reprendreLaSaisie();
    affichee.set(courante());
    if (champ !== undefined) {
      afterNextRender(() => champ.scrollIntoView({ block: 'center' }), { injector: injecteur });
    } else if (etapeDuFragment(fragment() ?? '', total()) !== null) {
      remonter();
    }
  });

  effect(() => {
    const numero = courante();
    const avant = untracked(affichee);
    if (avant === null || avant === numero) {
      return;
    }
    affichee.set(numero);
    afterNextRender(
      () => {
        hote
          .querySelector<HTMLElement>(`[data-etape="${numero}"] h2`)
          ?.focus({ preventScroll: true });
        remonter();
      },
      { injector: injecteur },
    );
  });

  return affichee.asReadonly();
}
