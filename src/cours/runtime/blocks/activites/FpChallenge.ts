import { type EscapedHtml, escapeHtml, safeHtml, VIDE } from '../../core/texte/html';
import { FpEnvoi } from '../contenu';
import { copierRappel, dossierDeRappel, type LigneDuDossier } from '../dossier';
import { type ContenuDeBrique, copierLeSocle } from '../rendu/projection';
import { chaineDe, estObjet, estTexteNonVide } from '../../core/texte/valeurs';
import type { StrategieServie } from '../retours';

export interface ChallengeProblemePublic extends ContenuDeBrique {
  readonly enonce: string;
  readonly invite: string;
  readonly rappel?: readonly LigneDuDossier[];
  readonly strategies: readonly [];
}

const ID_TENTATIVE = 'fp-challenge-tentative';
const OUVERT = safeHtml`open`;

function lireStrategie(valeur: unknown): StrategieServie | null {
  if (
    !estObjet(valeur) ||
    typeof valeur['id'] !== 'string' ||
    typeof valeur['libelle'] !== 'string'
  ) {
    return null;
  }
  const fausse = valeur['fausse'];
  return typeof fausse === 'boolean'
    ? { id: valeur['id'], libelle: valeur['libelle'], fausse }
    : { id: valeur['id'], libelle: valeur['libelle'] };
}

function lireStrategies(valeur: unknown): readonly StrategieServie[] {
  return Array.isArray(valeur)
    ? valeur.map(lireStrategie).filter((strategie) => strategie !== null)
    : [];
}

function copierProbleme(source: ChallengeProblemePublic): ChallengeProblemePublic {
  return {
    ...copierLeSocle(source),
    enonce: source.enonce,
    invite: source.invite,
    ...copierRappel(source),
    strategies: [],
  };
}

export class FpChallenge extends FpEnvoi<ChallengeProblemePublic> {
  private servies: readonly StrategieServie[] = [];
  private formateur: readonly StrategieServie[] = [];
  private interneRevele = false;
  private tentative = '';
  private garde: string | null = null;

  set tentativeGardee(valeur: string | null) {
    this.garde = estTexteNonVide(valeur) ? valeur : null;
    this.reprendreLaGarde();
    this.refreshSiConnecte();
  }

  protected override appliquerErreur(valeur: string | null): void {
    if (estTexteNonVide(valeur)) {
      this.reprendreLaGarde();
    }
    super.appliquerErreur(valeur);
  }

  private reprendreLaGarde(): void {
    if (this.garde !== null && !this.enEdition) {
      this.tentative = this.garde;
    }
  }

  get tentativeGardee(): string | null {
    return this.garde;
  }

  set probleme(valeur: ChallengeProblemePublic | null) {
    this.poserLeContenu(valeur, copierProbleme);
    this.refreshSiConnecte();
  }

  get probleme(): ChallengeProblemePublic | null {
    return this.interne;
  }

  set strategies(valeur: readonly StrategieServie[] | null) {
    this.servies = lireStrategies(valeur);
    if (this.servies.length > 0) {
      this.envoye = true;
    }
    this.refreshSiConnecte();
  }

  get strategies(): readonly StrategieServie[] {
    return this.servies;
  }

  set revele(valeur: boolean) {
    this.interneRevele = valeur === true;
    this.refreshSiConnecte();
  }

  get revele(): boolean {
    return this.interneRevele;
  }

  set corrige(valeur: unknown) {
    this.formateur =
      estObjet(valeur) && valeur['type'] === 'defi' ? lireStrategies(valeur['strategies']) : [];
    this.refreshSiConnecte();
  }

  protected reprendreLeBrouillon(brouillon: Readonly<Record<string, unknown>>): boolean {
    const tentative = chaineDe(brouillon, 'tentative');
    if (tentative === null) {
      return false;
    }
    this.tentative = tentative;
    return true;
  }

  protected override accepteLeBrouillon(): boolean {
    return true;
  }

  render(): EscapedHtml {
    const probleme = this.probleme;
    if (!probleme) {
      return this.attente();
    }
    const reponse =
      this.presentateur() || this.surPapier()
        ? safeHtml`<p class="fp-challenge__invite fp-texte-servi">${escapeHtml(probleme.invite)}</p>`
        : safeHtml`<label class="fp-challenge__invite fp-texte-servi" for="${escapeHtml(ID_TENTATIVE)}">${escapeHtml(probleme.invite)}</label>
        <textarea class="fp-challenge__champ" id="${escapeHtml(ID_TENTATIVE)}" data-testid="tentative" rows="4" aria-label="${escapeHtml(this.texte('challenge-reponse'))}">${escapeHtml(this.tentative)}</textarea>
        ${this.boutonDEnvoi(
          safeHtml`<button type="button" class="fp-challenge__envoyer" data-testid="envoyer">${escapeHtml(this.texte('envoyer'))}</button>`,
          'challenge-modifier',
          'fp-challenge__envoyer',
        )}
        <p class="fp-challenge__retour" aria-live="polite" data-testid="retour">${escapeHtml(this.message)}</p>
        ${this.annonces()}`;
    return safeHtml`
      <fieldset class="fp-carte fp-challenge__probleme">
        <legend class="fp-enonce">${escapeHtml(probleme.enonce)}</legend>
        <div class="fp-challenge__corps">
          ${dossierDeRappel(probleme.rappel)}
          ${reponse}
          ${this.correction()}
        </div>
      </fieldset>
    `;
  }

  private correction(): EscapedHtml {
    const connues = this.formateur.length > 0 ? this.formateur : this.servies;
    if (this.interneRevele || (this.presentateur() && this.surPapier())) {
      return this.liste(connues, true);
    }
    return this.presentateur() ? VIDE : this.liste(this.servies, false);
  }

  bind(racine: ShadowRoot): void {
    this.suivreAffichage(this.probleme?.id ?? null);
    this.brancherLaSaisie(
      racine,
      {
        champ: 'tentative',
        bouton: 'envoyer',
        verrouille: this.verrouille(),
      },
      {
        saisir: (tentative) => {
          this.tentative = tentative;
          this.signalerLeBrouillon({ tentative });
        },
        envoyer: (tentative) => this.envoyer(tentative),
      },
    );
    this.brancherModifier(racine);
  }

  private marque(strategie: StrategieServie): EscapedHtml {
    if (strategie.fausse !== true) {
      return VIDE;
    }
    return safeHtml`<span class="fp-challenge__marque" data-testid="marque">${escapeHtml(this.texte('challenge-fausse'))}</span>`;
  }

  private liste(strategies: readonly StrategieServie[], ouverte: boolean): EscapedHtml {
    if (strategies.length === 0) {
      return VIDE;
    }
    const lignes = strategies.map(
      (strategie) =>
        safeHtml`<li class="fp-challenge__strategie" data-testid="strategie" data-strategie="${escapeHtml(strategie.id)}"><span class="fp-challenge__libelle">${escapeHtml(strategie.libelle)}</span>${this.marque(strategie)}</li>`,
    );
    const attente =
      strategies.some((strategie) => strategie.fausse !== undefined) ||
      this.interneRevele ||
      this.surPapier()
        ? VIDE
        : safeHtml`<p class="fp-challenge__attente" data-testid="attente-revelation">${escapeHtml(this.texte('challenge-attente-revelation'))}</p>`;
    return safeHtml`<details class="fp-challenge__revelation" data-testid="revelation" ${ouverte ? OUVERT : VIDE}><summary class="fp-challenge__titre">${escapeHtml(this.texte(ouverte ? 'challenge-strategies' : 'challenge-reveler'))}</summary><ul class="fp-challenge__strategies">${lignes}</ul>${attente}</details>`;
  }

  protected effacerLaSaisie(): void {
    this.tentative = '';
    this.servies = [];
  }

  protected override peutRouvrir(): boolean {
    return this.servies.length > 0 && super.peutRouvrir();
  }

  protected override editionFermee(): boolean {
    return this.interneRevele || super.editionFermee();
  }

  protected override verdictRecu(): boolean {
    return this.servies.length > 0;
  }

  private envoyer(brut: string): void {
    if (this.verrouille()) {
      return;
    }
    this.tentative = brut;
    if (!estTexteNonVide(brut)) {
      this.refuserLEnvoi(this.texte('challenge-tentative-vide'));
      return;
    }
    this.conclureLEnvoi('fp-challenge-submit', { problemeId: this.probleme?.id, tentative: brut });
  }
}
