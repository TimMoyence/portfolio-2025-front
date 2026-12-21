import { type TracesEffets, surveillerEffets } from './effets-briques';
import { figerLesHorloges } from '../environnement/horloge-simulee';

export interface OptionsDeBanc<T extends HTMLElement> {
  readonly balise: string;
  readonly classe: CustomElementConstructor;
  readonly poser: (hote: T) => void;
  readonly instant?: Date | string;
}

export function enregistrerBrique(balise: string, classe: CustomElementConstructor): void {
  if (!customElements.get(balise)) {
    customElements.define(balise, classe);
  }
}

export function creerBrique<T extends HTMLElement>(balise: string, poser: (hote: T) => void): T {
  const hote = document.createElement(balise) as T;
  poser(hote);
  document.body.appendChild(hote);
  return hote;
}

export function installerBrique<T extends HTMLElement>(options: OptionsDeBanc<T>): TracesEffets {
  const { balise, classe, poser, instant } = options;
  let montee: T | null = null;
  let traces: TracesEffets | null = null;
  const courantes = (): TracesEffets => {
    if (traces === null) {
      throw new Error(`aucune brique ${balise} montee`);
    }
    return traces;
  };

  beforeAll(() => enregistrerBrique(balise, classe));

  beforeEach(() => {
    if (instant !== undefined) {
      figerLesHorloges(instant);
    }
    montee = creerBrique<T>(balise, (hote) => {
      traces = surveillerEffets(hote);
      poser(hote);
    });
  });

  afterEach(() => {
    courantes().restaurer();
    montee?.remove();
    if (instant !== undefined) {
      jasmine.clock().uninstall();
    }
  });

  return {
    get evenements(): string[] {
      return courantes().evenements;
    },
    get ecritures(): string[] {
      return courantes().ecritures;
    },
    restaurer: (): void => courantes().restaurer(),
  };
}

export function detailsEmis<T>(hote: HTMLElement, evenement: string): T[] {
  const recus: T[] = [];
  hote.addEventListener(evenement, (emis) => recus.push((emis as CustomEvent<T>).detail));
  return recus;
}

export function noeudOmbre<T extends Element = Element>(
  hote: HTMLElement,
  repere: string,
): T | null {
  return hote.shadowRoot?.querySelector<T>(`[data-testid="${repere}"]`) ?? null;
}

export function saisirLeTexte(champ: HTMLTextAreaElement, texte: string): void {
  champ.value = texte;
  champ.dispatchEvent(new Event('input', { bubbles: true }));
}

export function boutonModifier(hote: HTMLElement): HTMLButtonElement | null {
  return noeudOmbre<HTMLButtonElement>(hote, 'modifier');
}

export function noeudsOmbre<T extends Element = Element>(hote: HTMLElement, repere: string): T[] {
  return [...(hote.shadowRoot?.querySelectorAll<T>(`[data-testid="${repere}"]`) ?? [])];
}

export function cliquerOmbre(hote: HTMLElement, repere: string): void {
  noeudOmbre(hote, repere)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

export function libelleOmbre(hote: HTMLElement, repere: string): string {
  return texteOmbre(hote, repere).replace(/[ \t\n\r\f]+/g, ' ');
}

export function attendreLEnvoiVideRefuse(hote: HTMLElement): void {
  cliquerOmbre(hote, 'valider');
  expect(libelleOmbre(hote, 'retour')).toBe(
    'Saisissez au moins une valeur ou choisissez «\u00a0Je ne sais pas\u00a0»',
  );
}

export function attendreLeRefusEffaceALaFrappe(hote: HTMLElement, frapper: () => void): void {
  attendreLEnvoiVideRefuse(hote);
  frapper();
  expect(libelleOmbre(hote, 'retour')).toBe('');
}

export function attendreLeRenvoiEpuise(
  hote: HTMLElement,
  recus: readonly unknown[],
  envoisAttendus: number,
): void {
  const valider = noeudOmbre(hote, 'valider');
  if (!(valider instanceof HTMLButtonElement)) {
    throw new Error('aucun bouton valider');
  }
  expect(valider.disabled).toBeTrue();
  expect(valider.textContent?.trim()).not.toBe('Renvoyer les cases corrigées');
  cliquerOmbre(hote, 'valider');
  expect(recus.length).toBe(envoisAttendus);
}

export function attendreLaChargeInerte(hote: HTMLElement, repere: string, charge: string): void {
  expect(hote.shadowRoot?.querySelector('img')).toBeNull();
  expect(libelleOmbre(hote, repere)).toBe(charge);
}

export function attributDOption(
  hote: HTMLElement,
  option: string,
  attribut: string,
): string | null | undefined {
  return hote.shadowRoot?.querySelector(`[data-option="${option}"]`)?.getAttribute(attribut);
}

export function attendreLaSeuleOptionFausse(
  hote: HTMLElement,
  fausse: string,
  intacte: string,
): void {
  expect(attributDOption(hote, fausse, 'data-correction')).toBe('fausse');
  expect(attributDOption(hote, intacte, 'data-correction')).toBeNull();
}

export function racineOmbre(hote: HTMLElement): Element | null | undefined {
  return hote.shadowRoot?.querySelector('.fp-root');
}

export function roleAffiche(hote: HTMLElement): string | null | undefined {
  return racineOmbre(hote)?.getAttribute('data-role');
}

export function texteOmbre(hote: HTMLElement, repere: string): string {
  return noeudOmbre(hote, repere)?.textContent?.trim() ?? '';
}

export function lignesDuRappel(hote: HTMLElement): (string | undefined)[] {
  return [
    ...(hote.shadowRoot?.querySelectorAll('[data-testid="rappel"] dt, [data-testid="rappel"] dd') ??
      []),
  ].map((ligne) => ligne.textContent?.trim());
}
