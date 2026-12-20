import { LOCALE_ID } from '@angular/core';
import type { SlugDeFormation } from '../../app/core/config/formations-en-ligne';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';
import { ParisComponent } from '../../app/features/formations/en-ligne/paris/paris.component';
import type { Pari } from '../../app/features/formations/en-ligne/paris/pari.model';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';

export const NIVEAUX_DU_PROMPT: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'prompt-decideurs',
  'prompt-developpeurs',
];

export const parisDe = (slug: SlugDeFormation): readonly Pari[] => CONTENUS[slug].paris ?? [];

const reponseJuste = (pari: Pari): readonly number[] =>
  pari.forme === 'curseur' ? [pari.curseur.accepte.max] : pari.questions.map(({ juste }) => juste);

const reponseFausse = (pari: Pari): readonly number[] =>
  pari.forme === 'curseur'
    ? [pari.curseur.bornes.max - pari.curseur.depart + pari.curseur.bornes.min]
    : pari.questions.map(({ juste, options }) => (juste + 1) % options.length);

export interface ParisMontes {
  readonly racine: HTMLElement;
  readonly carte: (numero: number) => HTMLElement;
  readonly resultat: (numero: number) => string;
  readonly refus: (numero: number) => string;
  readonly bilan: () => string;
  readonly repondre: (numero: number, reponse: readonly number[]) => void;
  readonly parier: (numero: number) => void;
  readonly poser: (numero: number, issue: 'juste' | 'faux') => void;
  readonly decider: (numero: number, decision: 'garde' | 'change') => void;
  readonly rendre: () => void;
}

const LIBELLES = {
  garde: 'Je garde ma façon de faire',
  change: 'Je change ma façon de faire',
};

export function parisMontes(paris: readonly Pari[]): ParisMontes {
  const fixture = setupTestBed({
    imports: [ParisComponent],
    providers: [{ provide: LOCALE_ID, useValue: 'fr' }],
  }).createComponent(ParisComponent);
  const racine = poserLesEntrees(fixture, { paris }).nativeElement as HTMLElement;
  document.body.append(racine);

  const carte = (numero: number): HTMLElement => {
    const trouvee = racine.querySelectorAll<HTMLElement>('.pari').item(numero - 1);
    expect(trouvee).withContext(`pari ${numero} affiché`).not.toBeNull();
    return trouvee ?? document.createElement('div');
  };
  const rendre = (): void => fixture.detectChanges();
  const presser = (numero: number, libelle: string): void => {
    const bouton = [...carte(numero).querySelectorAll('button')].find(
      (candidat) => texteDe(candidat) === libelle,
    );
    expect(bouton).withContext(`pari ${numero} : « ${libelle} »`).toBeDefined();
    bouton?.click();
    rendre();
  };
  const repondre = (numero: number, reponse: readonly number[]): void => {
    const curseur = carte(numero).querySelector<HTMLInputElement>('input[type="range"]');
    if (curseur !== null) {
      curseur.value = String(reponse[0]);
      curseur.dispatchEvent(new Event('input', { bubbles: true }));
    }
    carte(numero)
      .querySelectorAll('fieldset')
      .forEach((question, rang) => {
        question.querySelectorAll<HTMLInputElement>('input[type="radio"]')[reponse[rang]]?.click();
      });
    rendre();
  };
  const parier = (numero: number): void => presser(numero, 'Je parie');

  return {
    racine,
    carte,
    resultat: (numero) => texteDe(carte(numero).querySelector('.pari__resultat')),
    refus: (numero) => texteDe(carte(numero).querySelector('[role="alert"]')),
    bilan: () => texteDe(racine.querySelector('.paris__bilan')),
    repondre,
    parier,
    poser: (numero, issue) => {
      const pari = paris[numero - 1];
      repondre(numero, issue === 'juste' ? reponseJuste(pari) : reponseFausse(pari));
      parier(numero);
    },
    decider: (numero, decision) => presser(numero, LIBELLES[decision]),
    rendre,
  };
}
