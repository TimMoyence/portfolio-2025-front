import { Injectable, computed, signal } from '@angular/core';
import { persistJson, readJson } from '../../../../cours/runtime/core/participant/storage';

export type Vue = 'ciel' | 'liste';

const CLE_DE_LA_VUE = 'fp.vue-des-realisations';

const vueRetenue = (): Vue => (readJson<unknown>(CLE_DE_LA_VUE) === 'liste' ? 'liste' : 'ciel');

@Injectable({ providedIn: 'root' })
export class VueDesRealisations {
  private readonly choix = signal(vueRetenue());

  readonly cielDessine = signal<boolean | undefined>(undefined);

  readonly vue = computed<Vue | undefined>(() => {
    const dessine = this.cielDessine();
    if (dessine === undefined) return undefined;
    return dessine ? this.choix() : 'liste';
  });

  choisir(vue: Vue): void {
    this.choix.set(vue);
    persistJson(CLE_DE_LA_VUE, vue);
  }
}
