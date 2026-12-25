import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, merge } from 'rxjs';

export function relireAuRetourDuLecteur(
  concerne: (cle: string) => boolean,
  relire: () => void,
): void {
  const fenetre = inject(DOCUMENT).defaultView;
  const destruction = inject(DestroyRef);

  afterNextRender(() => {
    relire();
    if (fenetre === null) {
      return;
    }
    merge(
      fromEvent<StorageEvent>(fenetre, 'storage').pipe(
        filter(({ key }) => key === null || concerne(key)),
      ),
      fromEvent<PageTransitionEvent>(fenetre, 'pageshow').pipe(
        filter(({ persisted }) => persisted),
      ),
    )
      .pipe(takeUntilDestroyed(destruction))
      .subscribe(relire);
  });
}
