import { LOCALE_ID } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot } from '@angular/router';
import { RenderMode } from '@angular/ssr';
import { of, Subject, throwError } from 'rxjs';
import type { ProgresDUneFormationDto } from '../../../../../contrat/types.gen';
import { buildAuthSession, buildAuthUser } from '../../../../testing/factories/auth.factory';
import {
  buildProgres,
  createAtelierPortStub,
} from '../../../../testing/factories/formations/atelier.factory';
import { refusDuBack } from '../../../../testing/factories/serveur/probleme-http.factory';
import { monterPageAuth } from '../../../../testing/http/page-auth';
import { setupTestBed } from '../../../../testing/setup-test-bed';
import { texteDe, textes } from '../../../../testing/texte/textes-dom';
import { routes } from '../../../app.routes';
import { serverRoutes } from '../../../app.routes.server';
import { authGuard } from '../../../core/guards/auth.guard';
import { ATELIER_PORT, type AtelierPort } from '../../../core/ports/atelier.port';
import { estIndexable } from '../../../core/seo/pages/pages-seo';
import { METADONNEES_DU_SITE } from '../../../core/seo/site-servi';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { ProfileComponent } from '../../profile/profile.component';
import { ProgresComponent } from './progres.component';

const CHEMIN = 'profil/progres-des-formations';
const PART = (valeur: number): string => `${valeur}\u00a0%`;

function monter(port: jasmine.SpyObj<AtelierPort>): ComponentFixture<ProgresComponent> {
  const fixture = setupTestBed({
    router: true,
    imports: [ProgresComponent],
    providers: [
      { provide: LOCALE_ID, useValue: 'fr' },
      { provide: ATELIER_PORT, useValue: port },
    ],
  }).createComponent(ProgresComponent);
  fixture.detectChanges();
  return fixture;
}

function pageAvec(...progres: readonly ProgresDUneFormationDto[]): HTMLElement {
  const port = createAtelierPortStub();
  port.progres.and.returnValue(of(progres));
  return monter(port).nativeElement as HTMLElement;
}

async function lienDuProfil(role: string): Promise<Element | null> {
  const { fixture } = await monterPageAuth(ProfileComponent);
  TestBed.inject(AuthStateService).login(
    buildAuthSession({ user: buildAuthUser({ roles: [role] }) }),
  );
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector(`a[href="/${CHEMIN}"]`);
}

describe('MES-3 · l’avant et l’après, pour l’administrateur', () => {
  it('cent cas refaits → le nombre, la part avant, la part après, sous le titre de la formation', () => {
    const page = pageAvec(buildProgres({ casRefaits: 100, avant: 41, apres: 72 }));

    expect(textes(page, 'h2')).toEqual(['Ce qui marche vraiment dans un prompt, au quotidien']);
    expect(textes(page, '.progres__total')).toEqual([
      `100 cas refaits · ${PART(41)} avant · ${PART(72)} après`,
    ]);
  });

  it('un seul cas, part nulle → le singulier, et 0 % affiché', () => {
    const page = pageAvec(buildProgres({ casRefaits: 1, avant: 0, apres: 100 }));

    expect(textes(page, '.progres__total')).toEqual([
      `1 cas refait · ${PART(0)} avant · ${PART(100)} après`,
    ]);
  });

  it('détail par hypothèse → son nom et ses parts, une question sans cas le dit', () => {
    const page = pageAvec(
      buildProgres({
        casRefaits: 4,
        avant: 25,
        apres: 75,
        hypotheses: [
          { question: 'expert', casRefaits: 4, avant: 25, apres: 75 },
          { question: 'tout-dire', casRefaits: 0 },
        ],
      }),
    );

    expect(textes(page, '.progres__hypotheses dt')).toEqual([
      'Jouer l’expert',
      'Tout dire au départ',
    ]);
    expect(textes(page, '.progres__hypotheses dd')).toEqual([
      `4 cas refaits · ${PART(25)} avant · ${PART(75)} après`,
      'Pas encore de réponse',
    ]);
  });

  for (const [atelier, attendu] of [
    [
      { corrections: 9, premier: 75, refaire: 80 },
      `Atelier\u00a0: ${PART(75)} des critères réussis · ${PART(80)} au refaire`,
    ],
    [{ corrections: 9, premier: 75 }, `Atelier\u00a0: ${PART(75)} des critères réussis`],
    [{ corrections: 1, refaire: 80 }, `Atelier\u00a0: ${PART(80)} au refaire`],
    [{ corrections: 2 }, 'Atelier\u00a0: aucun critère tranché'],
  ] as const) {
    it(`${attendu} → affiché sans « Pas encore de réponse »`, () => {
      const page = pageAvec(buildProgres({ formation: 'prouver-son-code-avec-une-ia', atelier }));

      expect(textes(page, '.progres__atelier')).toEqual([attendu]);
      expect(texteDe(page)).not.toContain('Pas encore de réponse');
      expect(page.querySelector('.progres__total')).toBeNull();
    });
  }

  it('ni cas ni atelier → « Pas encore de réponse », jamais 0 %', () => {
    const page = pageAvec(buildProgres());

    expect(texteDe(page)).toContain('Pas encore de réponse');
    expect(texteDe(page)).not.toContain('%');
  });

  it('lecture en cours → la page le dit, puis montre les formations', () => {
    const port = createAtelierPortStub();
    const reponse = new Subject<readonly ProgresDUneFormationDto[]>();
    port.progres.and.returnValue(reponse);
    const fixture = monter(port);
    const page = fixture.nativeElement as HTMLElement;

    expect(textes(page, '[role="status"]')).toEqual(['Lecture des progrès…']);

    reponse.next([buildProgres()]);
    fixture.detectChanges();

    expect(texteDe(page)).not.toContain('Lecture des progrès…');
    expect(page.querySelectorAll('h2').length).toBe(1);
  });

  it('lecture refusée → le message et un bouton qui relit', () => {
    const port = createAtelierPortStub();
    port.progres.and.returnValues(
      throwError(() => refusDuBack(500)),
      of([buildProgres()]),
    );
    const fixture = monter(port);
    const page = fixture.nativeElement as HTMLElement;

    expect(textes(page, '[role="alert"]')).toEqual(['Les progrès sont indisponibles. Réessayez.']);

    page.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelectorAll('h2').length).toBe(1);
  });

  it('profil → le lien pour l’administrateur seulement', async () => {
    expect(texteDe(await lienDuProfil('admin'))).toBe('Voir les progrès');
    TestBed.resetTestingModule();

    expect(await lienDuProfil('teacher')).toBeNull();
  });

  it('adresse → réservée à l’administrateur, rendue côté client, jamais indexée', async () => {
    const route = routes.find(({ path }) => path === CHEMIN);
    const [session, role] = route?.canActivate ?? [];
    setupTestBed({ router: true });
    const autorise = (roleDuCompte: string): unknown => {
      TestBed.inject(AuthStateService).login(
        buildAuthSession({ user: buildAuthUser({ roles: [roleDuCompte] }) }),
      );
      return TestBed.runInInjectionContext(() =>
        (role as CanActivateFn | undefined)?.(
          {} as ActivatedRouteSnapshot,
          {} as RouterStateSnapshot,
        ),
      );
    };
    const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === `/${CHEMIN}`);

    expect(session).toBe(authGuard);
    expect(autorise('admin')).toBeTrue();
    expect(String(autorise('teacher'))).toContain('/contact');
    expect(await route?.loadComponent?.()).toBe(ProgresComponent);
    expect(serverRoutes.find(({ path }) => path === CHEMIN)?.renderMode).toBe(RenderMode.Client);
    expect(page && estIndexable(page)).toBeFalse();
  });
});
