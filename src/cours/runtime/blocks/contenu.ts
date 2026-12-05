import { FpBlock } from './contenus/FpBlock';
import { type EscapedHtml, escapeHtml, safeHtml } from '../core/texte/html';
import { estChaineNonVide, estObjet, memeIdentifiant } from '../core/texte/valeurs';

interface CiblesDeSaisie {
  readonly champ: string;
  readonly bouton: string;
}

interface ReactionsDeSaisie {
  readonly saisir: (valeur: string) => void;
  readonly envoyer: (valeur: string) => void;
}

interface SaisieBranchee {
  readonly champ: HTMLInputElement | HTMLTextAreaElement;
  readonly bouton: HTMLButtonElement | null;
}

export abstract class FpContenu<Contenu extends { readonly id: string }> extends FpBlock {
  protected interne: Contenu | null = null;

  protected abstract repartirDeZero(): void;

  protected abstract reprendreLeBrouillon(brouillon: Readonly<Record<string, unknown>>): boolean;

  set brouillon(valeur: unknown) {
    if (estObjet(valeur) && this.accepteLeBrouillon() && this.reprendreLeBrouillon(valeur)) {
      this.noterBrouillonRepris();
      this.refreshSiConnecte();
    }
  }

  protected accepteLeBrouillon(): boolean {
    return true;
  }

  protected poserLeContenu(valeur: Contenu | null, copier: (source: Contenu) => Contenu): void {
    const change = !memeIdentifiant(valeur, this.interne);
    this.interne = valeur === null ? null : copier(valeur);
    if (change) {
      this.repartirDeZero();
    }
  }

  protected signalerLeBrouillon(valeur: unknown): void {
    if (!this.enApercu() && !this.presentateur()) {
      this.emit('fp-brouillon', { id: this.interne?.id ?? '', valeur });
    }
  }

  protected brancherLeChamp(
    racine: ShadowRoot,
    cibles: CiblesDeSaisie,
    reactions: ReactionsDeSaisie,
  ): SaisieBranchee | null {
    const champ = racine.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      `[data-testid="${cibles.champ}"]`,
    );
    const bouton = racine.querySelector<HTMLButtonElement>(`[data-testid="${cibles.bouton}"]`);
    if (champ === null) {
      return null;
    }
    champ.addEventListener('input', () => reactions.saisir(champ.value));
    bouton?.addEventListener('click', () => reactions.envoyer(champ.value));
    if (champ instanceof HTMLInputElement) {
      champ.addEventListener('keydown', (evenement) => {
        if (evenement.key === 'Enter') {
          evenement.preventDefault();
          reactions.envoyer(champ.value);
        }
      });
    }
    return { champ, bouton };
  }
}

export abstract class FpEnvoi<Contenu extends { readonly id: string }> extends FpContenu<Contenu> {
  protected message = '';
  protected envoye = false;
  protected enEdition = false;
  private brouillonDifere: { readonly valeur: unknown } | null = null;

  protected abstract effacerLaSaisie(): void;

  protected override accepteLeBrouillon(): boolean {
    return !this.envoye;
  }

  protected override signalerLeBrouillon(valeur: unknown): void {
    if (this.enEdition) {
      this.brouillonDifere = { valeur };
      return;
    }
    super.signalerLeBrouillon(valeur);
  }

  protected override appliquerErreur(valeur: string | null): void {
    if (estChaineNonVide(valeur)) {
      this.message = '';
    }
    super.appliquerErreur(valeur);
  }

  protected confierLeBrouillonEnvoye(): void {
    const difere = this.brouillonDifere;
    this.brouillonDifere = null;
    if (difere !== null) {
      super.signalerLeBrouillon(difere.valeur);
    }
  }

  protected repartirDeZero(): void {
    this.brouillonDifere = null;
    this.effacerLaSaisie();
    this.message = '';
    this.envoye = false;
    this.enEdition = false;
  }

  protected verdictRecu(): boolean {
    return false;
  }

  protected editionFermee(): boolean {
    return this.cloture;
  }

  protected verrouille(): boolean {
    if (this.enEdition) {
      return this.editionFermee();
    }
    return this.editionFermee() || this.verrouilleApresEnvoi(this.envoye, this.verdictRecu());
  }

  protected peutRouvrir(): boolean {
    return !this.enApercu() && !this.enEdition && !this.editionFermee() && this.verrouille();
  }

  protected boutonDEnvoi(envoi: EscapedHtml, cle: string, classe: string): EscapedHtml {
    return this.peutRouvrir()
      ? safeHtml`<button type="button" class="${escapeHtml(classe)}" data-testid="modifier">${escapeHtml(this.texte(cle))}</button>`
      : envoi;
  }

  protected brancherModifier(racine: ShadowRoot): void {
    this.brancherLesBoutons(racine, '[data-testid="modifier"]', false, () => this.rouvrir());
  }

  protected rouvrir(): void {
    this.enEdition = true;
    this.envoye = false;
    this.message = '';
    this.refresh();
  }

  protected brancherLaSaisie(
    racine: ShadowRoot,
    cibles: CiblesDeSaisie & { readonly verrouille: boolean },
    reactions: ReactionsDeSaisie,
  ): boolean {
    const saisie = this.brancherLeChamp(racine, cibles, reactions);
    if (saisie === null) {
      return false;
    }
    saisie.champ.disabled = cibles.verrouille;
    if (saisie.bouton !== null) {
      saisie.bouton.disabled = cibles.verrouille;
    }
    return true;
  }

  protected refuserLEnvoi(motif: string): void {
    this.message = motif;
    this.refresh();
  }

  protected conclureLEnvoi(evenement: string, detail: Readonly<Record<string, unknown>>): void {
    this.envoye = true;
    this.enEdition = false;
    this.confierLeBrouillonEnvoye();
    this.message = this.messageApresEnvoi();
    this.emit(evenement, { ...detail, dureeMs: this.depuisAffichage() });
    this.refresh();
  }
}

export abstract class FpEnvoiJuge<
  Contenu extends { readonly id: string },
  Verdict extends { readonly questionId: string },
> extends FpEnvoi<Contenu> {
  protected interneVerdict: Verdict | null = null;

  protected abstract estVerdict(valeur: unknown): valeur is Verdict;

  set verdict(valeur: Verdict | null) {
    this.interneVerdict =
      this.estVerdict(valeur) && valeur.questionId === this.interne?.id ? valeur : null;
    this.refreshSiConnecte();
  }

  get verdict(): Verdict | null {
    return this.interneVerdict;
  }

  protected override repartirDeZero(): void {
    super.repartirDeZero();
    this.interneVerdict = null;
  }

  protected override verdictRecu(): boolean {
    return this.interneVerdict !== null;
  }
}
