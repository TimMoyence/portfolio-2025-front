import { HttpErrorResponse } from '@angular/common/http';
import type { ChangeDetectorRef } from '@angular/core';
import { of, throwError, EMPTY, Subject } from 'rxjs';
import { refusDuBack } from '../../../testing/factories/serveur/probleme-http.factory';
import type { MessagesDeRefus } from './form-submit.utils';
import { confirmationIntacte, handleFormSubmit, messageDuRefus } from './form-submit.utils';

describe('confirmationIntacte', () => {
  it('tient tant que le formulaire confirmé n a pas été retouché', () => {
    expect(confirmationIntacte('Message envoyé.', { pristine: true })).toBeTrue();
  });

  it('cède dès qu un champ est retouché', () => {
    expect(confirmationIntacte('Message envoyé.', { pristine: false })).toBeFalse();
  });

  it('ne tient rien sans confirmation affichée, même vide', () => {
    expect(confirmationIntacte(undefined, { pristine: true })).toBeFalse();
    expect(confirmationIntacte('', { pristine: true })).toBeFalse();
  });

  it('ne tient rien sur un formulaire dont l état est inconnu', () => {
    expect(confirmationIntacte('Message envoyé.', { pristine: null })).toBeFalse();
  });
});

const REPLI = 'Le formulaire n’a pas pu partir.';
const REFUS_DU_FORMULAIRE = 'Vérifiez les champs du formulaire.';
const refusHttp = (status: number, detail: string | string[] = 'Invalid credentials') =>
  refusDuBack(status, detail);

describe('handleFormSubmit', () => {
  let cdr: jasmine.SpyObj<ChangeDetectorRef>;

  beforeEach(() => {
    cdr = jasmine.createSpyObj<ChangeDetectorRef>('ChangeDetectorRef', ['markForCheck']);
  });

  describe('le champ actif à l envoi rend le curseur au succès, avant que le formulaire se vide', () => {
    const monter = () => {
      const formulaire = document.createElement('form');
      const [champ, autre] = [document.createElement('input'), document.createElement('input')];
      formulaire.append(champ, autre);
      document.body.append(formulaire);
      champ.focus();
      return { formulaire, champ, autre };
    };

    for (const { cas, reponse, change, actif } of [
      { cas: 'succès', reponse: of('ok'), change: false, actif: 'aucun' },
      { cas: 'refus', reponse: throwError(() => refusHttp(400)), change: false, actif: 'champ' },
      { cas: 'succès, curseur déjà ailleurs', reponse: of('ok'), change: true, actif: 'autre' },
    ]) {
      it(`${cas} : ${actif}`, () => {
        const { formulaire, champ, autre } = monter();
        const envoi = new Subject<string>();
        handleFormSubmit(envoi, cdr, { fallbackError: REPLI });
        if (change) autre.focus();
        reponse.subscribe(envoi);
        const lu = { [String(document.activeElement === champ)]: 'champ' }['true'];

        expect(lu ?? (document.activeElement === autre ? 'autre' : 'aucun')).toBe(actif);
        formulaire.remove();
      });
    }
  });

  it('devrait appeler onSuccess et markForCheck sur next', () => {
    const onSuccess = jasmine.createSpy('onSuccess');

    handleFormSubmit(of('result'), cdr, {
      onSuccess,
      fallbackError: 'Erreur',
    });

    expect(onSuccess).toHaveBeenCalledWith('result');
    expect(cdr.markForCheck).toHaveBeenCalled();
  });

  function soumettreEnEchec(erreur: unknown): jasmine.Spy {
    const onError = jasmine.createSpy('onError');

    handleFormSubmit(
      throwError(() => erreur),
      cdr,
      {
        onError,
        fallbackError: REPLI,
        refus: { 400: REFUS_DU_FORMULAIRE },
      },
    );

    return onError;
  }

  it('dit le refus par le message du formulaire choisi selon le statut, avec le statut pour le suivi', () => {
    const onError = soumettreEnEchec(refusHttp(400, ['email must be an email']));

    expect(onError).toHaveBeenCalledOnceWith(REFUS_DU_FORMULAIRE, 400);
    expect(cdr.markForCheck).toHaveBeenCalled();
  });

  for (const [cas, retryAfter, attendu] of [
    [
      'une heure de blocage',
      '3600',
      'Trop de tentatives en peu de temps\u00a0: réessayez dans 60 min.',
    ],
    [
      'un reste de 58 min et 1 s',
      '3481',
      'Trop de tentatives en peu de temps\u00a0: réessayez dans 59 min.',
    ],
    ['un reste de 30 s', '30', 'Trop de tentatives en peu de temps\u00a0: réessayez dans 1 min.'],
  ] as const) {
    it(`dit l attente que le back sert par Retry-After pour un 429 (${cas})`, () => {
      const onError = soumettreEnEchec(
        refusDuBack(429, 'ThrottlerException: Too Many Requests', { 'Retry-After': retryAfter }),
      );

      expect(onError).toHaveBeenCalledOnceWith(attendu, 429);
    });
  }

  for (const [cas, entetes] of [
    ['sans Retry-After', {}],
    ['avec un Retry-After illisible', { 'Retry-After': 'Wed, 21 Oct 2026 07:28:00 GMT' }],
    ['avec un Retry-After nul', { 'Retry-After': '0' }],
  ] as const) {
    it(`ne promet aucune durée pour un 429 ${cas}`, () => {
      const onError = soumettreEnEchec(
        refusDuBack(429, 'ThrottlerException: Too Many Requests', entetes),
      );

      expect(onError).toHaveBeenCalledOnceWith(
        'Trop de tentatives en peu de temps\u00a0: réessayez plus tard.',
        429,
      );
    });
  }

  it('dit une adresse non vérifiée (403) à toute route protégée', () => {
    const onError = soumettreEnEchec(refusHttp(403, 'Email non verifie'));

    expect(onError).toHaveBeenCalledOnceWith(
      'Votre adresse e-mail n’est pas encore vérifiée\u00a0: ouvrez le lien reçu par e-mail pour activer votre compte.',
      403,
    );
  });

  for (const [cas, erreur, statut] of [
    ['un refus que le formulaire ne nomme pas', refusHttp(401), 401],
    ['une panne du back', refusHttp(500, 'Une erreur interne est survenue.'), 500],
    ['un back injoignable', new HttpErrorResponse({ status: 0, url: 'https://asilidesign.fr' }), 0],
    ['une erreur hors HTTP', new Error('Http failure response'), 0],
    ['un corps au message servi', { error: { message: 'Utilisateur inconnu' } }, 0],
  ] as const) {
    it(`replie sur le message du formulaire pour ${cas}, jamais sur le texte servi`, () => {
      const onError = soumettreEnEchec(erreur);

      expect(onError).toHaveBeenCalledOnceWith(REPLI, statut);
    });
  }

  it('devrait appeler onComplete et markForCheck sur complete', () => {
    const onComplete = jasmine.createSpy('onComplete');

    handleFormSubmit(EMPTY, cdr, {
      onComplete,
      fallbackError: 'Erreur',
    });

    expect(onComplete).toHaveBeenCalled();
    expect(cdr.markForCheck).toHaveBeenCalled();
  });

  it('appelle finalement après un refus comme après un succès, une seule fois chacun', () => {
    const apresUnRefus = jasmine.createSpy('apresUnRefus');
    const apresUnSucces = jasmine.createSpy('apresUnSucces');

    handleFormSubmit(
      throwError(() => refusHttp(400)),
      cdr,
      { fallbackError: REPLI, finalement: apresUnRefus },
    );
    handleFormSubmit(of('ok'), cdr, { fallbackError: REPLI, finalement: apresUnSucces });

    expect(apresUnRefus).toHaveBeenCalledTimes(1);
    expect(apresUnSucces).toHaveBeenCalledTimes(1);
  });

  it('devrait retourner un Subscription', () => {
    const sub = handleFormSubmit(of('value'), cdr, {
      fallbackError: 'Erreur',
    });

    expect(sub).toBeDefined();
    expect(typeof sub.unsubscribe).toBe('function');
  });

  it('devrait fonctionner sans callbacks optionnels', () => {
    expect(() =>
      handleFormSubmit(of('value'), cdr, {
        fallbackError: 'Erreur',
      }),
    ).not.toThrow();
    expect(cdr.markForCheck).toHaveBeenCalled();
  });
});

describe('messageDuRefus', () => {
  it('préfère le message du formulaire au message commun du même statut', () => {
    expect(messageDuRefus(refusHttp(429), { 429: 'Trois demandes par heure.' }, REPLI)).toBe(
      'Trois demandes par heure.',
    );
  });

  it('ne lit aucune propriété héritée pour un statut inconnu', () => {
    expect(messageDuRefus(refusHttp(418), {}, REPLI)).toBe(REPLI);
  });

  it('ne lit pas un message que la table du formulaire hérite au lieu de le porter', () => {
    const tableHeritee = Object.create({ 400: 'Message hérité.' }) as MessagesDeRefus;

    expect(messageDuRefus(refusHttp(400), tableHeritee, REPLI)).toBe(REPLI);
  });
});
