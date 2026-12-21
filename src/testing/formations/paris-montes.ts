import { LOCALE_ID } from '@angular/core';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';
import { pariARefaire } from '../../app/features/formations/en-ligne/paris/issue-d-un-pari';
import { ParisComponent } from '../../app/features/formations/en-ligne/paris/paris.component';
import type { Curseur, Pari } from '../../app/features/formations/en-ligne/paris/pari.model';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';

export const NIVEAUX_DU_PROMPT: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'prompt-decideurs',
  'prompt-developpeurs',
];

export const parisDe = (slug: SlugDeFormation): readonly Pari[] => CONTENUS[slug].paris ?? [];

const accepte = ({ accepte: { min, max } }: Curseur, valeur: number): boolean =>
  valeur >= min && valeur <= max;

export const reponseJuste = (pari: Pari): readonly number[] =>
  pari.forme === 'curseur' ? [pari.curseur.accepte.max] : pari.questions.map(({ juste }) => juste);

export const reponseFausse = (pari: Pari): readonly number[] => {
  if (pari.forme !== 'curseur') {
    return pari.questions.map(({ juste, options }) => (juste + 1) % options.length);
  }
  const { bornes, depart } = pari.curseur;
  const opposee = bornes.max - depart + bornes.min;
  return [accepte(pari.curseur, opposee) ? depart : opposee];
};

type Issue = 'juste' | 'faux';

const reponseDe = (pari: Pari, issue: Issue): readonly number[] =>
  issue === 'juste' ? reponseJuste(pari) : reponseFausse(pari);

export interface ParisMontes {
  readonly racine: HTMLElement;
  readonly carte: (numero: number) => HTMLElement;
  readonly refaire: (numero: number) => HTMLElement | null;
  readonly resultat: (numero: number) => string;
  readonly refus: (numero: number) => string;
  readonly bilan: () => string;
  readonly repondre: (numero: number, reponse: readonly number[]) => void;
  readonly parier: (numero: number) => void;
  readonly poser: (numero: number, issue: Issue) => void;
  readonly refaireEn: (numero: number, issue: Issue) => void;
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
  const refaire = (numero: number): HTMLElement | null =>
    carte(numero).parentElement?.querySelector<HTMLElement>('.refaire') ?? null;
  const rendre = (): void => fixture.detectChanges();
  const presser = (zone: HTMLElement | null, libelle: string): void => {
    const bouton = [...(zone?.querySelectorAll('button') ?? [])].find(
      (candidat) => texteDe(candidat) === libelle,
    );
    expect(bouton).withContext(`« ${libelle} »`).toBeDefined();
    bouton?.click();
    rendre();
  };
  const repondreDans = (zone: HTMLElement | null, reponse: readonly number[]): void => {
    const curseur = zone?.querySelector<HTMLInputElement>('input[type="range"]') ?? null;
    if (curseur !== null) {
      curseur.value = String(reponse[0]);
      curseur.dispatchEvent(new Event('input', { bubbles: true }));
    }
    zone?.querySelectorAll('fieldset').forEach((question, rang) => {
      question.querySelectorAll<HTMLInputElement>('input[type="radio"]')[reponse[rang]]?.click();
    });
    rendre();
  };
  const repondre = (numero: number, reponse: readonly number[]): void =>
    repondreDans(carte(numero), reponse);
  const parier = (numero: number): void => presser(carte(numero), 'Je parie');

  return {
    racine,
    carte,
    refaire,
    resultat: (numero) => texteDe(carte(numero).querySelector('.pari__resultat')),
    refus: (numero) => texteDe(carte(numero).querySelector('[role="alert"]')),
    bilan: () => texteDe(racine.querySelector('.paris__bilan')),
    repondre,
    parier,
    poser: (numero, issue) => {
      repondre(numero, reponseDe(paris[numero - 1], issue));
      parier(numero);
    },
    refaireEn: (numero, issue) => {
      repondreDans(refaire(numero), reponseDe(pariARefaire(paris[numero - 1]), issue));
      presser(refaire(numero), 'Je réponds');
    },
    decider: (numero, decision) => presser(carte(numero), LIBELLES[decision]),
    rendre,
  };
}
