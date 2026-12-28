import { HttpErrorResponse } from '@angular/common/http';
import type { ChangeDetectorRef } from '@angular/core';
import type { Observable, Subscription } from 'rxjs';
import { finalize } from 'rxjs';
import { messageDeLaLimiteAtteinte } from '../../core/http/limite-de-debit';

export type MessagesDeRefus = Readonly<Partial<Record<number, string>>>;

export const INFORMATIONS_REFUSEES = $localize`:@@formulaireRefusInformations:Certaines informations ont été refusées\u00a0: vérifiez les champs et réessayez.`;

export const MOT_DE_PASSE_NEUF_REFUSE = $localize`:@@formulaireRefusMotDePasseNeuf:Le nouveau mot de passe n’a pas été accepté\u00a0: il doit respecter la règle indiquée.`;

export const ADRESSE_NON_VERIFIEE = $localize`:@@formulaireRefusAdresseNonVerifiee:Votre adresse e-mail n’est pas encore vérifiée\u00a0: ouvrez le lien reçu par e-mail pour activer votre compte.`;

const REFUS_COMMUNS: MessagesDeRefus = {
  403: ADRESSE_NON_VERIFIEE,
};

function statutDuRefus(erreur: unknown): number {
  return erreur instanceof HttpErrorResponse ? erreur.status : 0;
}

function messageDuStatut(messages: MessagesDeRefus, statut: number): string | undefined {
  return Object.hasOwn(messages, statut) ? messages[statut] : undefined;
}

function messageCommun(erreur: unknown, statut: number): string | undefined {
  return messageDeLaLimiteAtteinte(erreur) ?? messageDuStatut(REFUS_COMMUNS, statut);
}

export function confirmationIntacte(
  confirmation: string | undefined,
  form: { readonly pristine: boolean | null },
): boolean {
  return !!confirmation && form.pristine === true;
}

export function messageDuRefus(erreur: unknown, refus: MessagesDeRefus, repli: string): string {
  const statut = statutDuRefus(erreur);
  return messageDuStatut(refus, statut) ?? messageCommun(erreur, statut) ?? repli;
}

export interface FormSubmitOptions<T> {
  onSuccess?: (result: T) => void;
  onError?: (message: string, statut: number) => void;
  onComplete?: () => void;
  finalement?: () => void;
  refus?: MessagesDeRefus;
  fallbackError: string;
}

function champActif(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const actif = document.activeElement;
  return actif instanceof HTMLElement && actif.matches('form :is(input, textarea, select)')
    ? actif
    : null;
}

export function handleFormSubmit<T>(
  source$: Observable<T>,
  cdr: ChangeDetectorRef,
  options: FormSubmitOptions<T>,
): Subscription {
  const champ = champActif();
  return source$
    .pipe(
      finalize(() => {
        options.finalement?.();
        cdr.markForCheck();
      }),
    )
    .subscribe({
      next: (result) => {
        champ?.blur();
        options.onSuccess?.(result);
        cdr.markForCheck();
      },
      error: (error: unknown) => {
        options.onError?.(
          messageDuRefus(error, options.refus ?? {}, options.fallbackError),
          statutDuRefus(error),
        );
        cdr.markForCheck();
      },
      complete: () => {
        options.onComplete?.();
        cdr.markForCheck();
      },
    });
}
