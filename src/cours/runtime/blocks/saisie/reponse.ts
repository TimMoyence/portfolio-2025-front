import { type EscapedHtml, escapeHtml, safeHtml } from '../../core/texte/html';
import { FpEnvoiJuge } from '../contenu';
import { estVerdictDeReponse, type VerdictDeReponse } from '../retours';

export abstract class FpReponse<Question extends { readonly id: string }> extends FpEnvoiJuge<
  Question,
  VerdictDeReponse
> {
  protected bonneReponse: string | null = null;

  protected abstract rendreLaQuestion(question: Question): EscapedHtml;

  protected estVerdict(valeur: unknown): valeur is VerdictDeReponse {
    return estVerdictDeReponse(valeur);
  }

  protected override preparerLaReprise(questionId: string): void {
    super.preparerLaReprise(questionId);
    this.rouvrir();
  }

  protected override conclureLEnvoi(
    evenement: string,
    detail: Readonly<Record<string, unknown>>,
  ): void {
    super.conclureLEnvoi(evenement, { ...detail, ...this.essaiEnvoye(this.interne?.id) });
  }

  render(): EscapedHtml {
    return this.interne === null ? this.attente() : this.rendreLaQuestion(this.interne);
  }

  protected suiviDeLEnvoi(): EscapedHtml {
    return safeHtml`<p aria-live="polite" data-testid="retour">${escapeHtml(this.message)}</p>
        ${this.verdictDeReponse(this.interneVerdict)}
        ${this.annonces()}`;
  }
}
