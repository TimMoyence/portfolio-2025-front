import { Injectable, signal } from '@angular/core';
import type { SceneDuLieu, VueDuRecit } from './scene/contrat-de-la-scene';

export interface RecitEnCours {
  readonly vue: () => VueDuRecit;
  readonly masque: () => boolean;
}

@Injectable({ providedIn: 'root' })
export class RecitDuLieu {
  readonly etat = signal<'prete' | 'plate' | null>(null);

  readonly scene = signal<SceneDuLieu | null>(null);

  enCours: RecitEnCours | null = null;
}
