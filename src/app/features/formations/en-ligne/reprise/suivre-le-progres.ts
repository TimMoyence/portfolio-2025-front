import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  effect,
  inject,
  linkedSignal,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, merge } from 'rxjs';
import {
  cleDuProgres,
  garderLeProgres,
  type Lecture,
  lireLeProgres,
  type Progres,
  PROGRES_NEUF,
} from './progres';

export function suivreLeProgres(
  lecture: Signal<Lecture>,
  affichee: Signal<number | null>,
): WritableSignal<Progres> {
  const fenetre = inject(DOCUMENT).defaultView;
  const destruction = inject(DestroyRef);
  const hydratee = signal(false);
  const progres = linkedSignal(() => (hydratee() ? lireLeProgres(lecture()) : PROGRES_NEUF));

  afterNextRender(() => {
    hydratee.set(true);
    if (fenetre === null) {
      return;
    }
    merge(
      fromEvent<StorageEvent>(fenetre, 'storage').pipe(
        filter(({ key }) => key === null || key === cleDuProgres(lecture().slug)),
      ),
      fromEvent<PageTransitionEvent>(fenetre, 'pageshow').pipe(
        filter(({ persisted }) => persisted),
      ),
    )
      .pipe(takeUntilDestroyed(destruction))
      .subscribe(() => progres.set(lireLeProgres(lecture())));
  });

  effect(() => {
    const etape = affichee() ?? 1;
    if (etape > untracked(progres).etape) {
      progres.update((avant) => ({ ...avant, etape }));
    }
  });

  effect(() => {
    if (progres().etape > 1) {
      garderLeProgres(untracked(lecture).slug, progres());
    }
  });

  return progres;
}
