import { Component, input, LOCALE_ID, model, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { CONTENUS } from '../../app/features/formations/en-ligne/contenus/contenus';
import { BilanDesHypothesesComponent } from '../../app/features/formations/en-ligne/bilan/bilan-des-hypotheses.component';
import { hypotheseARefaire } from '../../app/features/formations/en-ligne/hypotheses/issue-d-une-hypothese';
import { HypothesesComponent } from '../../app/features/formations/en-ligne/hypotheses/hypotheses.component';
import type {
  Curseur,
  Decisions,
  Hypothese,
  Passages,
} from '../../app/features/formations/en-ligne/hypotheses/hypothese.model';
import { presserLeBouton } from './presser-le-bouton';
import { poserLesEntrees } from '../page/montage-page';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';

export const NIVEAUX_DU_PROMPT: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'prompt-decideurs',
  'prompt-developpeurs',
];

export const hypothesesDe = (slug: SlugDeFormation): readonly Hypothese[] =>
  CONTENUS[slug].hypotheses ?? [];

const accepte = ({ accepte: { min, max } }: Curseur, valeur: number): boolean =>
  valeur >= min && valeur <= max;

const reponseJuste = (hypothese: Hypothese): readonly number[] =>
  hypothese.forme === 'curseur'
    ? [hypothese.curseur.accepte.max]
    : hypothese.questions.map(({ juste }) => juste);

const reponseFausse = (hypothese: Hypothese): readonly number[] => {
  if (hypothese.forme !== 'curseur') {
    return hypothese.questions.map(({ juste, options }) => (juste + 1) % options.length);
  }
  const { bornes, depart } = hypothese.curseur;
  const opposee = bornes.max - depart + bornes.min;
  return [accepte(hypothese.curseur, opposee) ? depart : opposee];
};

export type Issue = 'juste' | 'faux';

export const reponseDe = (hypothese: Hypothese, issue: Issue): readonly number[] =>
  issue === 'juste' ? reponseJuste(hypothese) : reponseFausse(hypothese);

export function choisirDans(zone: HTMLElement | null, reponse: readonly number[]): void {
  const curseur = zone?.querySelector<HTMLInputElement>('input[type="range"]') ?? null;
  if (curseur !== null) {
    curseur.value = String(reponse[0]);
    curseur.dispatchEvent(new Event('input', { bubbles: true }));
  }
  zone?.querySelectorAll('fieldset').forEach((question, rang) => {
    question.querySelectorAll<HTMLInputElement>('input[type="radio"]')[reponse[rang]]?.click();
  });
}

export interface HypothesesMontees {
  readonly racine: HTMLElement;
  readonly carte: (numero: number) => HTMLElement;
  readonly refaire: (numero: number) => HTMLElement | null;
  readonly resultat: (numero: number) => string;
  readonly choisies: (numero: number) => readonly string[];
  readonly refus: (numero: number) => string;
  readonly bilan: () => string;
  readonly repondre: (numero: number, reponse: readonly number[]) => void;
  readonly valider: (numero: number) => void;
  readonly poser: (numero: number, issue: Issue) => void;
  readonly refaireEn: (numero: number, issue: Issue) => void;
  readonly validerLeRefaire: (numero: number) => void;
  readonly decider: (numero: number, decision: 'garde' | 'change') => void;
  readonly rendre: () => void;
  readonly reessayer: (numero: number) => void;
  readonly reponses: () => Passages;
  readonly rouvrir: (passages: Passages) => HypothesesMontees;
}

const VALIDER = 'Je valide';

const LIBELLES = {
  garde: 'Je garde ma façon de faire',
  change: 'Je change ma façon de faire',
};

@Component({
  standalone: true,
  imports: [BilanDesHypothesesComponent, HypothesesComponent],
  template: `
    <app-hypotheses [hypotheses]="hypotheses()" [(passages)]="passages" [(decisions)]="decisions" />
    <app-bilan-des-hypotheses
      [hypotheses]="hypotheses()"
      [passages]="passages()"
      [decisions]="decisions()"
    />
  `,
})
class HypothesesEtBilanComponent {
  readonly hypotheses = input.required<readonly Hypothese[]>();
  readonly passages = model<Passages>({});
  readonly decisions = signal<Decisions>({});
}

function lireLesHypotheses(
  fixture: ComponentFixture<HypothesesEtBilanComponent>,
  hypotheses: readonly Hypothese[],
  passages: Passages,
): HypothesesMontees {
  const racine = poserLesEntrees(fixture, { hypotheses, passages }).nativeElement as HTMLElement;
  document.body.append(racine);

  const carte = (numero: number): HTMLElement => {
    const trouvee = racine.querySelectorAll<HTMLElement>('.hypothese').item(numero - 1);
    expect(trouvee).withContext(`hypothèse ${numero} affichée`).not.toBeNull();
    return trouvee ?? document.createElement('div');
  };
  const refaire = (numero: number): HTMLElement | null =>
    carte(numero).parentElement?.querySelector<HTMLElement>('.refaire') ?? null;
  const rendre = (): void => fixture.detectChanges();
  const presser = (zone: HTMLElement | null, libelle: string): void => {
    presserLeBouton(zone, libelle);
    rendre();
  };
  const repondreDans = (zone: HTMLElement | null, reponse: readonly number[]): void => {
    choisirDans(zone, reponse);
    rendre();
  };
  const repondre = (numero: number, reponse: readonly number[]): void =>
    repondreDans(carte(numero), reponse);
  const valider = (numero: number): void => presser(carte(numero), VALIDER);
  const validerLeRefaire = (numero: number): void => presser(refaire(numero), VALIDER);

  return {
    racine,
    carte,
    refaire,
    resultat: (numero) => texteDe(carte(numero).querySelector('.hypothese__resultat')),
    choisies: (numero) =>
      [...carte(numero).querySelectorAll<HTMLInputElement>('input:checked')].map(
        ({ value }) => value,
      ),
    refus: (numero) => texteDe(carte(numero).querySelector('[role="alert"]')),
    bilan: () => texteDe(racine.querySelector('.hypotheses__bilan')),
    repondre,
    valider,
    validerLeRefaire,
    poser: (numero, issue) => {
      repondre(numero, reponseDe(hypotheses[numero - 1], issue));
      valider(numero);
    },
    refaireEn: (numero, issue) => {
      repondreDans(refaire(numero), reponseDe(hypotheseARefaire(hypotheses[numero - 1]), issue));
      validerLeRefaire(numero);
    },
    decider: (numero, decision) => presser(carte(numero), LIBELLES[decision]),
    rendre,
    reessayer: (numero) => presser(refaire(numero), 'Réessayer'),
    reponses: () => fixture.componentInstance.passages(),
    rouvrir: (gardes) =>
      lireLesHypotheses(TestBed.createComponent(HypothesesEtBilanComponent), hypotheses, gardes),
  };
}

export function hypothesesMontees(hypotheses: readonly Hypothese[]): HypothesesMontees {
  const fixture = setupTestBed({
    imports: [HypothesesEtBilanComponent],
    providers: [{ provide: LOCALE_ID, useValue: 'fr' }],
  }).createComponent(HypothesesEtBilanComponent);
  return lireLesHypotheses(fixture, hypotheses, {});
}
