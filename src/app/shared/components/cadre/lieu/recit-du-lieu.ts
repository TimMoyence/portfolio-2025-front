import { Injectable, signal } from '@angular/core';
import type { PointDeVue, SceneDuLieu } from './scene/contrat-de-la-scene';

export interface RecitEnCours {
  readonly vue: () => PointDeVue | null;
  readonly masque: () => boolean;
}

@Injectable({ providedIn: 'root' })
export class RecitDuLieu {
  readonly etat = signal<'prete' | 'plate' | null>(null);

  readonly scene = signal<SceneDuLieu | null>(null);

  enCours: RecitEnCours | null = null;

  raconter(recit: RecitEnCours, fin: AbortSignal): void {
    this.enCours = recit;
    fin.addEventListener('abort', () => {
      if (this.enCours === recit) this.enCours = null;
    });
  }
}
