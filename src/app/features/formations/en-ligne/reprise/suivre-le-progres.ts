import {
  effect,
  linkedSignal,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { relireAuRetourDuLecteur } from './au-retour-du-lecteur';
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
  const hydratee = signal(false);
  const progres = linkedSignal(() => (hydratee() ? lireLeProgres(lecture()) : PROGRES_NEUF));

  relireAuRetourDuLecteur(
    (cle) => cle === cleDuProgres(lecture().slug),
    () => {
      hydratee.set(true);
      progres.set(lireLeProgres(lecture()));
    },
  );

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
