import type { ExplicationServie, Role } from '../../../content/types';
import { adoptCoursStyles } from '../../design/sheet';
import { texte as traduire } from '../../core/texte/i18n';
import { suivreLesDefileurs } from '../../core/ecran/defileur';
import { dureeMonotoneDepuis, instantMonotone } from '../../core/saisie/duree';
import { DESACTIVE, type EscapedHtml, escapeHtml, safeHtml, VIDE } from '../../core/texte/html';
import { formaterPart } from '../../core/texte/typographie';
import { estChaineNonVide } from '../../core/texte/valeurs';
import { suivreLesZonesDeSaisie } from '../../core/saisie/zone-de-saisie';
import type {
  CorrectionServie,
  DetailDeVerdict,
  VerdictDeProduction,
  VerdictDeReponse,
} from '../retours';

const ATTRIBUTS_DE_REPERE: readonly string[] = [
  'data-testid',
  'data-nom',
  'data-cle',
  'data-rang',
  'data-etape',
  'data-carte',
  'data-option',
  'data-enigme',
  'data-etat-pulse',
];

interface Foyer {
  readonly selecteur: string;
  readonly debut: number | null;
  readonly fin: number | null;
}

export function estAcquis({ correcte, correction }: VerdictDeReponse): boolean {
  return correcte || correction?.secondEssaiJuste === true;
}

function cleDuVerdict(juste: boolean): string {
  return juste ? 'verdict-juste' : 'verdict-a-revoir';
}

function echapperAttribut(valeur: string): string {
  return valeur.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
}

const TYPES_SELECTIONNABLES: ReadonlySet<string> = new Set([
  'text',
  'search',
  'url',
  'tel',
  'password',
]);

function selectionnable(element: Element): element is HTMLInputElement | HTMLTextAreaElement {
  return (
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && TYPES_SELECTIONNABLES.has(element.type))
  );
}

function positionDeSaisie(element: HTMLElement): { debut: number | null; fin: number | null } {
  return selectionnable(element)
    ? { debut: element.selectionStart, fin: element.selectionEnd }
    : { debut: null, fin: null };
}

export abstract class FpBlock extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['data-cours-role', 'data-apercu', 'data-papier', 'etat'];
  }

  protected readonly racine: ShadowRoot;

  private idAffiche: string | null = null;
  private affiche = 0;
  private interneDejaRepondu = false;
  private interneCloture = false;
  private interneErreur: string | null = null;
  private interneExplications: readonly ExplicationServie[] = [];
  private brouillonRepris = false;
  private readonly secondsEssais = new Map<string, 'ouverte' | 'envoyee'>();
  private arreterSesZonesDeSaisie: () => void = () => undefined;

  constructor() {
    super();
    this.racine = this.attachShadow({ mode: 'open' });
  }

  abstract render(): EscapedHtml;
  abstract bind(racine: ShadowRoot): void;

  set dejaRepondu(valeur: boolean) {
    this.interneDejaRepondu = valeur === true;
    this.refreshSiConnecte();
  }

  get dejaRepondu(): boolean {
    return this.interneDejaRepondu;
  }

  set cloture(valeur: boolean) {
    this.interneCloture = valeur === true;
    this.refreshSiConnecte();
  }

  get cloture(): boolean {
    return this.interneCloture && !this.enApercu();
  }

  set explications(valeur: readonly ExplicationServie[] | null | undefined) {
    this.interneExplications = Array.isArray(valeur) ? valeur : [];
    this.refreshSiConnecte();
  }

  get explications(): readonly ExplicationServie[] {
    return this.interneExplications;
  }

  set erreur(valeur: string | null) {
    this.appliquerErreur(valeur);
  }

  get erreur(): string | null {
    return this.interneErreur;
  }

  protected appliquerErreur(valeur: string | null): void {
    this.interneErreur = estChaineNonVide(valeur) ? valeur : null;
    this.refreshSiConnecte();
  }

  connectedCallback(): void {
    try {
      adoptCoursStyles(this.racine);
      this.refresh();
    } catch (erreur) {
      this.signalerErreur(erreur);
    }
  }

  disconnectedCallback(): void {
    this.arreterSesZonesDeSaisie();
  }

  attributeChangedCallback(): void {
    try {
      this.refreshSiConnecte();
    } catch (erreur) {
      this.signalerErreur(erreur);
    }
  }

  protected refreshSiConnecte(): void {
    if (this.isConnected) {
      try {
        this.refresh();
      } catch (erreur) {
        this.signalerErreur(erreur);
      }
    }
  }

  roleActuel(): Role {
    return this.getAttribute('data-cours-role') === 'presentateur' ? 'presentateur' : 'etudiant';
  }

  presentateur(): boolean {
    return this.roleActuel() === 'presentateur';
  }

  enApercu(): boolean {
    return this.hasAttribute('data-apercu');
  }

  surPapier(): boolean {
    return this.hasAttribute('data-papier');
  }

  protected casesAImprimer(options: readonly { readonly libelle: string }[]): EscapedHtml[] {
    return options.map(
      (option) => safeHtml`<li data-testid="case">${escapeHtml(option.libelle)}</li>`,
    );
  }

  texte(cle: string): string {
    return traduire(cle);
  }

  emit(nom: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(nom, { detail, bubbles: true, composed: true }));
  }

  suivreAffichage(id: string | null): void {
    if (id !== this.idAffiche) {
      this.idAffiche = id;
      this.affiche = instantMonotone();
    }
  }

  protected suivreEtSaisir(id: string | null): boolean {
    this.suivreAffichage(id);
    return !this.presentateur();
  }

  protected suivreEtRafraichir(id: string | null): void {
    this.suivreAffichage(id);
    this.refreshSiConnecte();
  }

  depuisAffichage(): number {
    return dureeMonotoneDepuis(this.affiche);
  }

  restantDepuisAffichage(dureeMs: number): number {
    return Math.max(0, dureeMs - this.depuisAffichage());
  }

  refresh(): void {
    const foyer = this.reperer(this.racine.activeElement);
    this.racine.innerHTML = safeHtml`<div class="fp-root" data-role="${escapeHtml(this.roleActuel())}">${this.render()}${this.explicationsRevelees()}</div>`;
    this.bind(this.racine);
    this.brancherLeVerdict(this.racine);
    suivreLesDefileurs(this.racine);
    this.suivreSesZonesDeSaisie();
    if (foyer !== null && this.racine.activeElement === null) {
      this.restaurer(foyer);
    }
  }

  protected rafraichirZone(zone: string, contenu: EscapedHtml): void {
    const cible = this.racine.querySelector<HTMLElement>(`[data-zone="${zone}"]`);
    if (cible === null) {
      this.refresh();
      return;
    }
    cible.innerHTML = contenu;
    suivreLesDefileurs(cible);
    this.suivreSesZonesDeSaisie();
  }

  private suivreSesZonesDeSaisie(): void {
    this.arreterSesZonesDeSaisie();
    this.arreterSesZonesDeSaisie = suivreLesZonesDeSaisie(this.racine);
  }

  protected verrouilleApresEnvoi(envoye: boolean, verdictRecu: boolean): boolean {
    if (this.enApercu()) {
      return false;
    }
    return (
      (envoye && this.interneErreur === null) ||
      verdictRecu ||
      this.interneDejaRepondu ||
      this.interneCloture
    );
  }

  protected messageApresEnvoi(): string {
    return this.texte(this.enApercu() ? 'apercu' : 'reponse-enregistree');
  }

  protected noterBrouillonRepris(): void {
    this.brouillonRepris = true;
  }

  protected oublierLeBrouillonRepris(): void {
    this.brouillonRepris = false;
  }

  protected attente(): EscapedHtml {
    return safeHtml`<p data-testid="attente">${escapeHtml(this.texte('chargement'))}</p>`;
  }

  protected annonces(): EscapedHtml {
    const erreur =
      this.interneErreur === null
        ? VIDE
        : safeHtml`<p class="fp-alerte" role="alert" data-testid="erreur">${escapeHtml(this.interneErreur)}</p>`;
    const deja = this.interneDejaRepondu
      ? safeHtml`<p class="fp-annonce" role="status" data-testid="deja-repondu">${escapeHtml(this.texte('deja-repondu'))}</p>`
      : VIDE;
    const brouillon =
      this.brouillonRepris && !this.interneDejaRepondu
        ? safeHtml`<p class="fp-annonce" role="status" data-testid="brouillon-restaure">${escapeHtml(this.texte('brouillon-restaure'))}</p>`
        : VIDE;
    const close =
      this.interneCloture && !this.enApercu()
        ? safeHtml`<p class="fp-annonce" role="status" data-testid="reponses-closes">${escapeHtml(this.texte('reponses-closes'))}</p>`
        : VIDE;
    return safeHtml`${erreur}${deja}${brouillon}${close}`;
  }

  private explicationsRevelees(): EscapedHtml {
    if (this.interneExplications.length === 0) {
      return VIDE;
    }
    const lignes = this.interneExplications.map(
      ({ reference, texte }) =>
        safeHtml`<li data-testid="explication" data-cle="${escapeHtml(reference)}">${escapeHtml(texte)}</li>`,
    );
    return safeHtml`<section class="fp-encadre fp-explications" data-testid="explications"><p class="fp-explications__titre">${escapeHtml(this.texte('worked-correction'))}</p><ul>${lignes}</ul></section>`;
  }

  protected etatDuDetail(detail: DetailDeVerdict): EscapedHtml {
    const etat = detail.juste ? 'confirme' : 'a-revoir';
    return safeHtml`data-etat="${escapeHtml(etat)}" title="${escapeHtml(detail.libelleConfusion ?? '')}"`;
  }

  protected verdictDeReponse(verdict: VerdictDeReponse | null): EscapedHtml {
    if (verdict === null) {
      return VIDE;
    }
    const { questionId, correction } = verdict;
    const repris = correction?.secondEssaiJuste === true;
    const acquis = estAcquis(verdict);
    const indice = acquis ? null : (correction?.indice ?? verdict.libelleConfusion);
    const confusion =
      indice === null
        ? VIDE
        : safeHtml` <span class="fp-verdict__confusion" data-testid="confusion">${escapeHtml(indice)}</span>`;
    const reessayer = this.peutReessayer(questionId, correction?.secondEssaiOuvert === true)
      ? safeHtml`<button type="button" class="fp-bouton-neutre" data-testid="reessayer" data-cle="${escapeHtml(questionId)}">${escapeHtml(this.texte('reessayer'))}</button>`
      : VIDE;
    const titre = repris ? 'verdict-juste-au-second' : cleDuVerdict(acquis);
    return safeHtml`<p class="fp-verdict" role="status" data-testid="verdict" data-etat="${escapeHtml(acquis ? 'confirme' : 'a-revoir')}"><strong>${escapeHtml(this.texte(titre))}</strong>${confusion}</p>${reessayer}${this.correctionDuVerdict(correction, acquis)}`;
  }

  protected correctionDuVerdict(
    correction: CorrectionServie | undefined,
    acquis: boolean,
  ): EscapedHtml {
    if (correction === undefined) {
      return VIDE;
    }
    const { calcul, bonneReponse, lecon, leconServie } = correction;
    const explique = this.interneExplications.some(({ texte }) => texte === calcul);
    const detail =
      calcul === null || explique
        ? VIDE
        : safeHtml`<p class="fp-encadre" data-testid="calcul">${escapeHtml(calcul)}</p>`;
    const reponse =
      acquis || calcul !== null || bonneReponse === null
        ? VIDE
        : safeHtml`<p class="fp-encadre" data-testid="bonne-reponse-servie">${escapeHtml(this.texte('bonne-reponse'))} ${escapeHtml(bonneReponse)}</p>`;
    if (lecon === null) {
      return safeHtml`${detail}${reponse}`;
    }
    const renvoi = leconServie
      ? safeHtml`<button type="button" class="fp-bouton-neutre" data-testid="lecon">${escapeHtml(lecon)}</button>`
      : safeHtml`<p class="fp-annonce" data-testid="lecon">${escapeHtml(lecon)}</p>`;
    return safeHtml`${detail}${reponse}${renvoi}`;
  }

  protected seReprend(): boolean {
    return true;
  }

  protected preparerLaReprise(questionId: string): void {
    this.secondsEssais.set(questionId, 'ouverte');
    this.interneErreur = null;
  }

  protected auSecondEssai(questionId: string | undefined): boolean {
    return questionId !== undefined && this.secondsEssais.get(questionId) === 'ouverte';
  }

  protected essaiEnvoye(questionId: string | undefined): { readonly secondEssai?: true } {
    if (questionId === undefined || !this.auSecondEssai(questionId)) {
      return {};
    }
    this.secondsEssais.set(questionId, 'envoyee');
    return { secondEssai: true };
  }

  private peutReessayer(questionId: string, ouvert: boolean): boolean {
    const reprise = this.secondsEssais.get(questionId);
    return (
      ouvert &&
      this.seReprend() &&
      !this.presentateur() &&
      !this.cloture &&
      (reprise === undefined || (reprise === 'envoyee' && this.interneErreur !== null))
    );
  }

  private brancherLeVerdict(racine: ShadowRoot): void {
    this.brancherLesBoutons(racine, '[data-testid="reessayer"]', false, ({ dataset }) => {
      this.preparerLaReprise(dataset['cle'] ?? '');
      this.refresh();
    });
    this.brancherLesBoutons(racine, 'button[data-testid="lecon"]', false, ({ textContent }) =>
      this.emit('fp-lecon-ouvrir', { titre: textContent }),
    );
  }

  protected verdictDeProduction(
    verdict: VerdictDeProduction | null,
    cleDuDecompte: string,
    justes: number,
    total: number,
  ): EscapedHtml {
    if (verdict === null) {
      return VIDE;
    }
    if (verdict.neSaitPas) {
      return safeHtml`<p class="fp-verdict" role="status" data-testid="verdict"><strong>${escapeHtml(this.texte('verdict-ne-sait-pas'))}</strong></p>${this.correctionDuVerdict(verdict.correction, false)}`;
    }
    const pourcentage = formaterPart(verdict.score);
    return safeHtml`<p class="fp-verdict" role="status" data-testid="verdict" data-etat="${escapeHtml(verdict.correcte ? 'confirme' : 'a-revoir')}"><strong>${escapeHtml(this.texte(cleDuVerdict(verdict.correcte)))}</strong> <span data-testid="decompte">${escapeHtml(this.texte(cleDuDecompte))} ${justes}/${total}</span> <span data-testid="score">${escapeHtml(this.texte('verdict-score'))} ${escapeHtml(pourcentage)}</span></p>${this.correctionDuVerdict(verdict.correction, verdict.correcte)}`;
  }

  protected boutonNeSaitPas(desactive: boolean): EscapedHtml {
    return safeHtml`<button type="button" class="fp-bouton-neutre" data-testid="je-ne-sais-pas" ${desactive ? DESACTIVE : VIDE}>${escapeHtml(this.texte('je-ne-sais-pas'))}</button>`;
  }

  protected brancherLesBoutons(
    racine: ShadowRoot,
    selecteur: string,
    verrouille: boolean,
    agir: (bouton: HTMLButtonElement) => void,
  ): void {
    for (const bouton of racine.querySelectorAll<HTMLButtonElement>(selecteur)) {
      bouton.disabled = verrouille;
      if (!verrouille) {
        bouton.addEventListener('click', () => agir(bouton));
      }
    }
  }

  private signalerErreur(erreur: unknown): void {
    this.dispatchEvent(
      new CustomEvent('fp-block-error', {
        detail: erreur,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private reperer(element: Element | null): Foyer | null {
    if (!(element instanceof HTMLElement)) {
      return null;
    }
    const attributs = ATTRIBUTS_DE_REPERE.filter((nom) => element.hasAttribute(nom)).map(
      (nom) => `[${nom}="${echapperAttribut(element.getAttribute(nom) ?? '')}"]`,
    );
    if (attributs.length === 0) {
      return null;
    }
    const { debut, fin } = positionDeSaisie(element);
    return { selecteur: `${element.localName}${attributs.join('')}`, debut, fin };
  }

  private restaurer(foyer: Foyer): void {
    const cible = this.racine.querySelector<HTMLElement>(foyer.selecteur);
    if (cible === null || cible.hasAttribute('disabled')) {
      return;
    }
    cible.focus({ preventScroll: true });
    if (selectionnable(cible) && foyer.debut !== null && foyer.fin !== null) {
      cible.setSelectionRange(foyer.debut, foyer.fin);
    }
  }
}
