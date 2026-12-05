import { zSaveFreeResponseRequestDto } from '../../../../../contrat/zod.gen';
import { type EscapedHtml, enParagraphes, escapeHtml, safeHtml, VIDE } from '../../core/texte/html';
import { causeDuRefusLu, estLuParLeFormateur } from '../../core/envoi/etat-libre';
import { estTexteNonVide } from '../../core/texte/valeurs';
import { type ContenuDeBrique, copierLeSocle } from '../rendu/projection';
import { FpRedaction } from '../saisie/redaction';

export interface QuestionLibre {
  readonly id: string;
  readonly question: string;
  readonly placeholder?: string;
}

export interface ProCas extends ContenuDeBrique {
  readonly metier: string;
  readonly situation: string;
  readonly geste: string | null;
  readonly consequence: string | null;
  readonly questionsLibres?: readonly QuestionLibre[];
}

const LONGUEUR_MAX_REPONSE_LIBRE = zSaveFreeResponseRequestDto.shape.response.maxLength ?? Infinity;

function copierQuestion({ id, question, placeholder }: QuestionLibre): QuestionLibre {
  return placeholder === undefined ? { id, question } : { id, question, placeholder };
}

function copierCas(source: ProCas): ProCas {
  return {
    ...copierLeSocle(source),
    metier: source.metier,
    situation: source.situation,
    geste: source.geste,
    consequence: source.consequence,
    ...(source.questionsLibres === undefined
      ? {}
      : { questionsLibres: source.questionsLibres.map(copierQuestion) }),
  };
}

export class FpPro extends FpRedaction<ProCas> {
  protected readonly cleDuBrouillon = 'reponses';
  private ecranRevele = false;

  set revele(valeur: boolean) {
    this.ecranRevele = valeur;
    this.refreshSiConnecte();
  }

  get revele(): boolean {
    return this.ecranRevele;
  }

  protected override apresLesGardes(): void {
    super.apresLesGardes();
    if (this.validee()) {
      this.oublierLeBrouillonRepris();
    }
  }

  set cas(valeur: ProCas | null) {
    this.poserLeContenu(valeur, copierCas);
    this.refreshSiConnecte();
  }

  get cas(): ProCas | null {
    return this.interne;
  }

  render(): EscapedHtml {
    if (this.cas === null) {
      return this.attente();
    }
    return this.dossier(this.questionsLibres());
  }

  bind(racine: ShadowRoot): void {
    if (!this.suivreEtSaisir(this.interne?.id ?? null) || this.questions().length === 0) {
      return;
    }
    const verrouille = this.verrouille();
    this.brancherLesZones(racine, 'data-question', verrouille, {
      apresSaisie: () => this.effacerRappel(racine),
    });
    this.brancherLesBoutons(racine, '[data-testid="valider"]', verrouille, () => this.valider());
    this.brancherLesBoutons(racine, '[data-testid="modifier"]', false, () => this.modifier());
  }

  protected override accepteLeBrouillon(): boolean {
    return super.accepteLeBrouillon() && !this.validee();
  }

  protected override verrouille(): boolean {
    return super.verrouille() || this.figee();
  }

  protected override messageApresEnvoi(): string {
    return this.enApercu() ? super.messageApresEnvoi() : '';
  }

  private questions(): readonly QuestionLibre[] {
    return this.interne?.questionsLibres ?? [];
  }

  private validee(): boolean {
    const questions = this.questions();
    return (
      questions.length > 0 &&
      questions.every((question) => estTexteNonVide(this.gardes[question.id]))
    );
  }

  private figee(): boolean {
    return !this.enApercu() && this.validee() && (!this.enEdition || this.ecranRevele);
  }

  private refus(): string | undefined {
    return this.refusParmi(this.questions().map((question) => question.id));
  }

  private retour(): string {
    if (this.enEdition && this.figee()) {
      return causeDuRefusLu('phase_fermee');
    }
    const refus = this.refus();
    if (this.message.length > 0 || (refus === undefined && !this.figee())) {
      return this.message;
    }
    if (refus !== undefined) {
      if (!this.validee()) {
        return this.texte('pro-non-enregistree');
      }
      return causeDuRefusLu(refus);
    }
    const lus = this.questions().every((question) => {
      const etat = this.etats[question.id];
      return etat === undefined || estLuParLeFormateur(etat);
    });
    return lus ? this.texte('reponse-enregistree') : '';
  }

  private texteAffiche(id: string): string {
    const enVol = this.envoye && this.refus() === undefined;
    return this.figee() && !enVol ? (this.gardes[id] ?? '') : this.texteDe(id);
  }

  private modifier(): void {
    this.repartirDesTextes(this.gardes);
    this.rouvrir();
  }

  private boutonDeLaMission(): EscapedHtml {
    if (!this.figee()) {
      return safeHtml`<button type="button" class="fp-pro__valider" data-testid="valider">${escapeHtml(this.texte('valider'))}</button>`;
    }
    const enVol = this.questions().some((question) => this.etats[question.id] === 'envoi');
    return this.refus() === undefined && !this.ecranRevele && !enVol
      ? safeHtml`<button type="button" class="fp-pro__valider" data-testid="modifier">${escapeHtml(this.texte('pro-modifier'))}</button>`
      : VIDE;
  }

  private dossier(suite: EscapedHtml): EscapedHtml {
    const cas = this.cas;
    if (cas === null) {
      return VIDE;
    }
    return safeHtml`
      <aside class="fp-scene fp-pro__cas">
        ${this.metier(cas)}
        <div class="fp-prose fp-pro__corps">
          <p data-testid="situation">${enParagraphes(cas.situation, 'fp-pro__paragraphe')}</p>
          ${this.geste(cas)}
          ${this.consequence(cas)}
        </div>
        ${suite}
      </aside>
    `;
  }

  private metier(cas: ProCas): EscapedHtml {
    if (!estTexteNonVide(cas.metier)) {
      return VIDE;
    }
    return safeHtml`<p class="fp-badge fp-pro__metier" data-testid="metier">${escapeHtml(cas.metier)}</p>`;
  }

  private geste(cas: ProCas): EscapedHtml {
    const geste = cas.geste;
    if (!estTexteNonVide(geste)) {
      return VIDE;
    }
    return safeHtml`<div class="fp-encadre fp-pro__geste">
      <h3 class="fp-pro__intitule">${escapeHtml(this.texte('pro-geste'))}</h3>
      <p class="fp-pro__geste-texte" data-testid="geste">${escapeHtml(geste)}</p>
    </div>`;
  }

  private consequence(cas: ProCas): EscapedHtml {
    const retombee = cas.consequence;
    if (!estTexteNonVide(retombee)) {
      return VIDE;
    }
    return safeHtml`<p class="fp-pro__consequence" data-testid="consequence">${escapeHtml(this.texte('pro-consequence'))} ${escapeHtml(retombee)}</p>`;
  }

  private questionsLibres(): EscapedHtml {
    const questions = this.questions();
    if (questions.length === 0) {
      return VIDE;
    }
    const projetees = this.presentateur();
    const lignes = questions.map((question) =>
      projetees ? this.enonce(question) : this.champ(question),
    );
    const envoi = projetees
      ? VIDE
      : safeHtml`${this.boutonDeLaMission()}
        <p class="fp-pro__retour" aria-live="polite" data-testid="retour">${escapeHtml(this.retour())}</p>`;
    return safeHtml`
      <div class="fp-prose fp-pro__reponses">
        <ol class="fp-pro__questions">${lignes}</ol>
        ${envoi}
      </div>
      ${projetees ? VIDE : this.annonces()}
    `;
  }

  private enonce(question: QuestionLibre): EscapedHtml {
    return safeHtml`<li class="fp-pro__question fp-texte-servi" data-testid="question-libre">${escapeHtml(question.question)}</li>`;
  }

  private champ(question: QuestionLibre): EscapedHtml {
    const identifiant = `fp-pro-reponse-${question.id}`;
    return safeHtml`
      <li class="fp-pro__question">
        <label class="fp-pro__libelle fp-texte-servi" for="${escapeHtml(identifiant)}">${escapeHtml(question.question)}</label>
        <textarea class="fp-pro__champ" id="${escapeHtml(identifiant)}" data-question="${escapeHtml(question.id)}" placeholder="${escapeHtml(question.placeholder ?? '')}" maxlength="${LONGUEUR_MAX_REPONSE_LIBRE}" rows="3">${escapeHtml(this.texteAffiche(question.id))}</textarea>
      </li>
    `;
  }

  private effacerRappel(racine: ShadowRoot): void {
    if (this.message.length === 0) {
      return;
    }
    this.message = '';
    const retour = racine.querySelector<HTMLElement>('[data-testid="retour"]');
    if (retour !== null) {
      retour.textContent = '';
    }
  }

  private valider(): void {
    const cas = this.interne;
    if (cas === null) {
      return;
    }
    this.envoyerLesTextes(
      this.questions().map((question) => question.id),
      'pro-reponse-vide',
      'fp-pro-submit',
      (reponses) => ({ casId: cas.id, reponses }),
    );
  }
}
