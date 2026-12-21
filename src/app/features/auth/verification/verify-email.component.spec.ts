import { HttpErrorResponse } from '@angular/common/http';
import { TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { Observable } from 'rxjs';
import { Subject, of, throwError } from 'rxjs';
import type { AuthSession, AuthUser } from '../../../core/models/auth.model';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { buildAuthSession, buildAuthUser } from '../../../../testing/factories/auth.factory';
import { refusDuBack } from '../../../../testing/factories/serveur/probleme-http.factory';
import { fournirLaRoute } from '../../../../testing/factories/serveur/route.factory';
import { monterPageAuth } from '../../../../testing/http/page-auth';
import { VerifyEmailComponent } from './verify-email.component';

async function verifier(
  token: string | null,
  reponse: Observable<{ message: string }> = of({ message: 'Adresse email verifiee avec succes.' }),
  compte: { connecte: AuthUser; relu: Observable<AuthUser> } | null = null,
  restauration: Observable<AuthSession> = throwError(() => refusDuBack(401)),
) {
  const page = await monterPageAuth(VerifyEmailComponent, [
    fournirLaRoute({ requete: token === null ? {} : { token } }),
  ]);
  page.authService.refresh.and.returnValue(restauration);
  if (compte !== null) {
    TestBed.inject(AuthStateService).login(buildAuthSession({ user: compte.connecte }));
    page.authService.me.and.returnValue(compte.relu);
  }
  page.authService.verifyEmail.and.returnValue(reponse);
  const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  page.fixture.detectChanges();
  return { ...page, navigate, texte: () => page.fixture.nativeElement.textContent as string };
}

function lienDuBouton(fixture: { nativeElement: HTMLElement }): string | null {
  return (
    fixture.nativeElement.querySelector('app-auth-success a.btn')?.getAttribute('href') ?? null
  );
}

describe('VerifyEmailComponent', () => {
  it('dit la vérification réussie par son propre texte, puis mène à la connexion', fakeAsync(async () => {
    const { authService, fixture, navigate, texte } = await verifier('a'.repeat(64));
    flushMicrotasks();

    expect(authService.verifyEmail).toHaveBeenCalledOnceWith('a'.repeat(64));
    fixture.detectChanges();
    expect(texte()).toContain('Votre adresse e-mail est vérifiée\u00a0: votre compte est activé.');
    expect(texte()).not.toContain('verifiee avec succes');
    expect(texte()).toContain('Vous allez être redirigé vers la page de connexion…');
    expect(lienDuBouton(fixture)).toBe('/login');

    tick(3000);
    expect(navigate).toHaveBeenCalledOnceWith(['/login']);
    expect(authService.me).not.toHaveBeenCalled();
    expect(TestBed.inject(AuthStateService).isLoggedIn()).toBeFalse();
  }));

  describe('ouvert depuis l e-mail dans un onglet neuf, sans session en memoire', () => {
    it('restaure la session du navigateur apres la verification : le compte lu est verifie', fakeAsync(async () => {
      const verifie = buildAuthUser({ email: 'jean@exemple.fr', emailVerified: true });
      const { authService } = await verifier(
        'd'.repeat(64),
        undefined,
        null,
        of(buildAuthSession({ user: verifie })),
      );
      flushMicrotasks();

      const etat = TestBed.inject(AuthStateService);
      expect(authService.refresh).toHaveBeenCalledTimes(1);
      expect(etat.isLoggedIn()).toBeTrue();
      expect(etat.user()?.emailVerified).toBeTrue();
      etat.clearSession();
      tick(3000);
    }));

    it('n annonce aucune suite tant que la session se restaure', fakeAsync(async () => {
      const restauration = new Subject<AuthSession>();
      const { fixture, navigate, texte } = await verifier(
        'f'.repeat(64),
        undefined,
        null,
        restauration,
      );

      fixture.detectChanges();
      expect(texte()).toContain(
        'Votre adresse e-mail est vérifiée\u00a0: votre compte est activé.',
      );
      expect(texte()).not.toContain('Vous allez être redirigé');
      expect(lienDuBouton(fixture)).toBeNull();
      tick(3000);
      expect(navigate).not.toHaveBeenCalled();

      restauration.next(
        buildAuthSession({
          user: buildAuthUser({ email: 'jean@exemple.fr', emailVerified: true }),
        }),
      );
      restauration.complete();
      flushMicrotasks();
      fixture.detectChanges();
      expect(texte()).toContain('Vous allez être redirigé vers votre profil…');
      expect(lienDuBouton(fixture)).toBe('/profil');
      expect(navigate).toHaveBeenCalledOnceWith(['/profil']);
      TestBed.inject(AuthStateService).clearSession();
    }));

    it('dit et mene le compte restaure vers son profil, jamais vers la connexion', fakeAsync(async () => {
      const verifie = buildAuthUser({ email: 'jean@exemple.fr', emailVerified: true });
      const { fixture, navigate, texte } = await verifier(
        'e'.repeat(64),
        undefined,
        null,
        of(buildAuthSession({ user: verifie })),
      );
      flushMicrotasks();

      fixture.detectChanges();
      expect(texte()).toContain('Vous allez être redirigé vers votre profil…');
      expect(texte()).not.toContain('page de connexion');
      expect(lienDuBouton(fixture)).toBe('/profil');
      tick(3000);
      expect(navigate).toHaveBeenCalledOnceWith(['/profil']);
      TestBed.inject(AuthStateService).clearSession();
    }));
  });

  describe('pour un compte connecte dont l adresse attend sa verification', () => {
    const connecte = buildAuthUser({ email: 'jean@exemple.fr', emailVerified: false });

    async function verifierEnEtantConnecte(relu: Observable<AuthUser>) {
      const { authService } = await verifier('c'.repeat(64), undefined, { connecte, relu });
      expect(authService.me).toHaveBeenCalledTimes(1);
      return TestBed.inject(AuthStateService);
    }

    it('relit le compte apres la verification : son bandeau d adresse a verifier s efface', fakeAsync(async () => {
      const etat = await verifierEnEtantConnecte(of({ ...connecte, emailVerified: true }));

      expect(etat.user()?.emailVerified).toBeTrue();
      expect(etat.isLoggedIn()).toBeTrue();
      tick(3000);
      expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnceWith(['/profil']);
      etat.clearSession();
    }));

    it('garde la session ouverte quand le lien verifiait une autre adresse que la sienne', fakeAsync(async () => {
      const etat = await verifierEnEtantConnecte(
        throwError(() => refusDuBack(403, 'Email non verifie')),
      );

      expect(etat.isLoggedIn()).toBeTrue();
      expect(etat.user()).toEqual(connecte);
      tick(3000);
    }));
  });

  for (const [cas, erreur, attendu] of [
    [
      'un lien inconnu, expiré ou déjà utilisé (404)',
      refusDuBack(404, 'Lien invalide ou expiré.'),
      'La vérification a échoué\u00a0: le lien est invalide ou a expiré.',
    ],
    [
      'un back injoignable',
      new HttpErrorResponse({ status: 0, url: 'https://asilidesign.fr' }),
      'La vérification n’a pas pu aboutir pour le moment\u00a0: réessayez dans un instant.',
    ],
    [
      'trop de tentatives (429)',
      refusDuBack(429, 'ThrottlerException: Too Many Requests', { 'Retry-After': '3600' }),
      'Trop de tentatives en peu de temps\u00a0: réessayez dans 60 min.',
    ],
  ] as const) {
    it(`dit ${cas} par un message localisé, jamais par le texte servi`, async () => {
      const { fixture, texte } = await verifier(
        'b'.repeat(64),
        throwError(() => erreur),
      );

      fixture.detectChanges();
      expect(fixture.componentInstance.errorMessage).toBe(attendu);
      expect(texte()).toContain(attendu);
      expect(texte()).toContain('Retour à la connexion');
    });
  }

  it('envoie le jeton du lien sans les blancs qui l entourent', async () => {
    const { authService } = await verifier('  jeton-du-mail \n');

    expect(authService.verifyEmail).toHaveBeenCalledOnceWith('jeton-du-mail');
  });

  for (const [cas, token] of [
    ['sans jeton', null],
    ['dont le jeton n est fait que de blancs', '   '],
  ] as const) {
    it(`n appelle pas le back pour un lien ${cas}, et le dit sans jargon`, async () => {
      const { authService, fixture, texte } = await verifier(token);

      fixture.detectChanges();
      expect(authService.verifyEmail).not.toHaveBeenCalled();
      expect(texte()).toContain(
        'Le lien de vérification est incomplet\u00a0: ouvrez-le depuis l’e-mail reçu.',
      );
    });
  }
});
