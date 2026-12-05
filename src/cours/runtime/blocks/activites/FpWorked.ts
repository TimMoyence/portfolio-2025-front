import { type EscapedHtml, escapeHtml, safeHtml, VIDE } from '../../core/texte/html';
import { entierBorne } from '../../core/texte/valeurs';
import { causeDuRefusLu } from '../../core/envoi/etat-libre';
import { lignesDeCalculHtml } from '../rendu/calculs';
import { copierRappel, dossierDeRappel, type LigneDuDossier } from '../dossier';
import { type ContenuDeBrique, copierLeSocle } from '../rendu/projection';
import { FpRedaction } from '../saisie/redaction';

export interface WorkedEtape {
  readonly id: string;
  readonly intitule: string;
  readonly raisonnement: string;
  readonly invite: string;
}

export interface WorkedExemple extends ContenuDeBrique {
  readonly enonce: string;
  readonly rappel?: readonly LigneDuDossier[];
  readonly etapes: readonly WorkedEtape[];
}

function copierEtape(etape: WorkedEtape): WorkedEtape {
  return {
    id: etape.id,
    intitule: etape.intitule,
    raisonnement: etape.raisonnement,
    invite: etape.invite,
  };
}

function copierExemple(source: WorkedExemple): WorkedExemple {
  return {
    ...copierLeSocle(source),
    enonce: source.enonce,
    ...copierRappel(source),
    etapes: source.etapes.map(copierEtape),
  };
}

export class FpWorked extends FpRedaction<WorkedExemple> {
  protected readonly cleDuBrouillon = 'redactions';
  private montrees = 0;
  private estPilote = false;

  set exemple(valeur: WorkedExemple | null) {
    this.poserLeContenu(valeur, copierExemple);
    this.refreshSiConnecte();
  }

  get exemple(): WorkedExemple | null {
    const source = this.interne;
    if (source === null) {
      return null;
    }
    return {
      ...copierLeSocle(source),
      enonce: source.enonce,
      ...copierRappel(source),
      etapes: source.etapes.map((etape, rang) => this.projeterEtape(etape, rang)),
    };
  }

  set etayage(valeur: number | null | undefined) {
    if (typeof valeur === 'number') {
      this.montrees = this.borner(valeur);
      this.refreshSiConnecte();
    }
  }

  get etayage(): number {
    return this.montrees;
  }

  set pilote(valeur: boolean | null | undefined) {
    this.estPilote = valeur === true;
    this.refreshSiConnecte();
  }

  render(): EscapedHtml {
    const exemple = this.exemple;
    if (exemple === null) {
      return this.attente();
    }
    if (this.estPilote || this.presentateur()) {
      return this.etapesPilotees(exemple);
    }
    return safeHtml`
      <section class="fp-carte fp-scene fp-worked__exemple">
        <p class="fp-enonce fp-worked__enonce" data-testid="enonce">${escapeHtml(exemple.enonce)}</p>
        ${dossierDeRappel(exemple.rappel)}
        <p class="fp-worked__consigne">${escapeHtml(this.texte(this.surPapier() ? 'worked-consigne-papier' : 'worked-consigne'))}</p>
        <ol class="fp-worked__etapes">${exemple.etapes.map((etape, rang) => this.etape(etape, rang))}</ol>
        ${this.surPapier() ? VIDE : this.envoi()}
      </section>
    `;
  }

  private envoi(): EscapedHtml {
    return safeHtml`
      ${this.boutonDEnvoi(
        safeHtml`<button type="button" class="fp-worked__valider" data-testid="valider">${escapeHtml(this.texte('valider'))}</button>`,
        'worked-modifier',
        'fp-worked__valider',
      )}
      <p class="fp-worked__retour" aria-live="polite" data-testid="retour">${escapeHtml(this.retour())}</p>
      ${this.annonces()}
    `;
  }

  bind(racine: ShadowRoot): void {
    if (!this.suivreEtSaisir(this.interne?.id ?? null) || this.estPilote) {
      return;
    }
    const verrouille = this.verrouille();
    this.brancherLesZones(racine, 'data-etape', verrouille, {
      aLaSortie: (cle) => this.envoyerEtape(cle),
    });
    this.brancherLesBoutons(
      racine,
      '[data-testid="valider"]',
      verrouille || this.aCompleter().length === 0,
      () => this.valider(),
    );
    this.brancherModifier(racine);
  }

  private etapesPilotees(exemple: WorkedExemple): EscapedHtml {
    return safeHtml`
      <section class="fp-carte fp-scene fp-worked__exemple" data-pilote="${escapeHtml(String(this.estPilote))}">
        <p class="fp-enonce fp-worked__enonce" data-testid="enonce">${escapeHtml(exemple.enonce)}</p>
        ${dossierDeRappel(exemple.rappel)}
        <ol class="fp-worked__etapes">${exemple.etapes.map((etape, rang) => this.etapeProjetee(etape, rang))}</ol>
      </section>
    `;
  }

  private total(): number {
    return this.interne?.etapes.length ?? 0;
  }

  private borner(valeur: number): number {
    return entierBorne(valeur, 0, this.total(), this.montrees);
  }

  private montree(rang: number): boolean {
    return rang < this.montrees || (this.surPapier() && this.presentateur());
  }

  private projeterEtape(etape: WorkedEtape, rang: number): WorkedEtape {
    if (this.montree(rang)) {
      return copierEtape(etape);
    }
    return { ...copierEtape(etape), raisonnement: '' };
  }

  private carteDEtape(
    etape: WorkedEtape,
    rang: number,
    corps: (resolue: boolean) => EscapedHtml,
  ): EscapedHtml {
    const resolue = this.montree(rang);
    return safeHtml`
      <li class="fp-worked__etape" data-testid="etape" data-etape="${escapeHtml(etape.id)}" data-resolue="${escapeHtml(String(resolue))}">
        <p class="fp-worked__intitule">${escapeHtml(etape.intitule)}</p>
        ${corps(resolue)}
      </li>
    `;
  }

  private etape(etape: WorkedEtape, rang: number): EscapedHtml {
    return this.carteDEtape(
      etape,
      rang,
      (resolue) => safeHtml`
        ${resolue ? this.saisieFigee(etape) : this.redaction(etape)}
        ${resolue && etape.raisonnement !== '' ? this.correction(etape) : VIDE}
      `,
    );
  }

  private correction(etape: WorkedEtape): EscapedHtml {
    return safeHtml`
      <p class="fp-worked__demande" data-testid="correction">${escapeHtml(this.texte('worked-correction'))}</p>
      ${this.raisonnement(etape)}
    `;
  }

  private etapeProjetee(etape: WorkedEtape, rang: number): EscapedHtml {
    return this.carteDEtape(
      etape,
      rang,
      (resolue) => safeHtml`
        <p class="fp-worked__invite fp-texte-servi" data-testid="question">${escapeHtml(etape.invite)}</p>
        ${resolue ? this.correction(etape) : VIDE}
      `,
    );
  }

  private raisonnement(etape: WorkedEtape): EscapedHtml {
    return safeHtml`<p data-testid="raisonnement" data-etape="${escapeHtml(etape.id)}">${lignesDeCalculHtml(etape.raisonnement)}</p>`;
  }

  private redaction(etape: WorkedEtape): EscapedHtml {
    const identifiant = `fp-worked-saisie-${etape.id}`;
    return safeHtml`
      <label class="fp-worked__invite fp-texte-servi" for="${escapeHtml(identifiant)}">${escapeHtml(etape.invite)}</label>
      <textarea class="fp-worked__champ" id="${escapeHtml(identifiant)}" data-testid="saisie" data-etape="${escapeHtml(etape.id)}" rows="3">${escapeHtml(this.texteDe(etape.id))}</textarea>
    `;
  }

  private saisieFigee(etape: WorkedEtape): EscapedHtml {
    return safeHtml`
      <p class="fp-worked__invite fp-texte-servi">${escapeHtml(etape.invite)}</p>
      <p class="fp-worked__reponse" data-testid="saisie-figee" data-etape="${escapeHtml(etape.id)}">${escapeHtml(this.texteEnvoye(etape.id))}</p>
    `;
  }

  private envoyerEtape(cle: string): void {
    const exemple = this.interne;
    const texte = this.texteDe(cle).trim();
    if (exemple === null || texte.length === 0 || this.verrouille()) {
      return;
    }
    this.retenirLEnvoi({ [cle]: texte });
    this.emit('fp-worked-submit', {
      exempleId: exemple.id,
      redactions: { [cle]: texte },
      dureeMs: this.depuisAffichage(),
    });
    this.confierLeBrouillonEnvoye();
  }

  private refusDesEtapes(): string | undefined {
    return this.refusParmi(this.interne?.etapes.map((etape) => etape.id) ?? []);
  }

  protected override etatsAffiches(): string {
    return this.refusDesEtapes() ?? '';
  }

  private retour(): string {
    const refus = this.refusDesEtapes();
    return refus === undefined ? this.message : causeDuRefusLu(refus);
  }

  protected override peutRouvrir(): boolean {
    return this.refusDesEtapes() === undefined && super.peutRouvrir();
  }

  protected override editionFermee(): boolean {
    return this.aCompleter().length === 0 || super.editionFermee();
  }

  private aCompleter(): readonly WorkedEtape[] {
    return this.interne?.etapes.slice(this.montrees) ?? [];
  }

  private valider(): void {
    const exemple = this.interne;
    if (exemple === null) {
      return;
    }
    this.envoyerLesTextes(
      this.aCompleter().map((etape) => etape.id),
      'worked-etape-vide',
      'fp-worked-submit',
      (redactions) => ({ exempleId: exemple.id, redactions }),
    );
  }

  protected override effacerLaSaisie(): void {
    super.effacerLaSaisie();
    this.montrees = 0;
  }
}
