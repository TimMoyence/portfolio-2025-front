import { HttpErrorResponse } from '@angular/common/http';
import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { aLaPage } from '../../../testing/page/chemin-de-la-page';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { NgForm } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import type { AuditStreamEvent } from '../../core/models/audit-request.model';
import { AUDIT_REQUEST_PORT } from '../../core/ports/audit-request.port';
import { GrowthAuditComponent } from './growth-audit.component';
import { annonces } from '../../../testing/dom/annonces';
import { erreursApresSaisie, texteDuBlocDuChamp } from '../../../testing/dom/champ-de-formulaire';
import {
  buildAuditCompletedEvent,
  buildAuditCreateResponse,
  buildAuditFailedEvent,
  buildAuditProgressEvent,
  buildAuditSummaryResponse,
  buildAuditStreamHeartbeat,
  buildAuditTimeoutEvent,
  buildClientReport,
  createAuditRequestPortStub,
} from '../../../testing/factories/audit-request.factory';
import { refusDuBack } from '../../../testing/factories/serveur/probleme-http.factory';
import {
  champsAntiRobotDeChaqueSaisie,
  SAISIES_MESUREES,
} from '../../../testing/dom/saisies-mesurees';

function buildValidForm(): NgForm {
  return jasmine.createSpyObj<NgForm>('NgForm', ['resetForm'], {
    valid: true,
  });
}

function remplirEtSoumettre(component: GrowthAuditComponent, rgpdConsent: boolean): void {
  component.auditFormState = {
    websiteName: 'https://example.com',
    contactMethod: 'EMAIL',
    contactValue: 'test@example.com',
  };
  component.rgpdConsent = rgpdConsent;

  component.submit(buildValidForm());
}

describe('GrowthAuditComponent', () => {
  const auditServiceMock = createAuditRequestPortStub();

  beforeEach(async () => {
    auditServiceMock.submit.calls.reset();
    auditServiceMock.confirmer.calls.reset();
    auditServiceMock.getSummary.calls.reset();
    auditServiceMock.stream.calls.reset();

    auditServiceMock.submit.and.returnValue(of(buildAuditCreateResponse({ auditId: 'audit-id' })));
    auditServiceMock.confirmer.and.returnValue(of({ auditId: 'audit-confirme' }));
    auditServiceMock.getSummary.and.returnValue(of(buildAuditSummaryResponse()));
    auditServiceMock.stream.and.returnValue(of(buildAuditStreamHeartbeat()));

    await TestBed.configureTestingModule({
      imports: [GrowthAuditComponent],
      providers: [{ provide: AUDIT_REQUEST_PORT, useValue: auditServiceMock }, provideRouter([])],
    }).compileComponents();
  });

  describe('S3 — une demande par courriel ne part qu après confirmation', () => {
    const JETON = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    function ouvrirLeLien(plateforme: 'browser' | 'server' = 'browser') {
      TestBed.overrideProvider(PLATFORM_ID, { useValue: plateforme });
      const route = { snapshot: { queryParamMap: convertToParamMap({ token: JETON }) } };
      TestBed.overrideProvider(ActivatedRoute, { useValue: route });
      const navigation = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      fixture.detectChanges();
      return { component: fixture.componentInstance, navigation, route };
    }

    it('annonce le lien de confirmation sans ouvrir le suivi tant que l adresse n est pas confirmée', () => {
      const enAttente = buildAuditCreateResponse({
        auditId: 'audit-en-attente',
        status: 'UNCONFIRMED',
        heuresDeValiditeDeLaConfirmation: 48,
      });
      auditServiceMock.submit.and.returnValue(of(enAttente));
      const fixture = TestBed.createComponent(GrowthAuditComponent);

      remplirEtSoumettre(fixture.componentInstance, true);

      expect(fixture.componentInstance.successMessage).toContain('valable 48 heures');
      expect(fixture.componentInstance.auditId).toBeUndefined();
      expect(auditServiceMock.stream).not.toHaveBeenCalled();
    });

    it('confirme la demande par le jeton du lien, le retire de l adresse et suit l audit', () => {
      const { component, navigation, route } = ouvrirLeLien();

      expect(auditServiceMock.confirmer).toHaveBeenCalledOnceWith(JETON);
      expect(navigation).toHaveBeenCalledOnceWith([], {
        relativeTo: route as unknown as ActivatedRoute,
        queryParams: { token: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      expect(component.successMessage).toBe(component.formLabels.confirmee);
      expect(component.auditId).toBe('audit-confirme');
      expect(auditServiceMock.stream).toHaveBeenCalledWith('audit-confirme');
    });

    it('dit un lien invalide ou expiré (404) sans ouvrir de suivi', () => {
      auditServiceMock.confirmer.and.returnValue(
        throwError(() => refusDuBack(404, 'Lien invalide ou expiré.')),
      );

      const { component } = ouvrirLeLien();

      expect(component.errorMessage).toBe(component.formLabels.lienDeConfirmationRefuse);
      expect(auditServiceMock.stream).not.toHaveBeenCalled();
    });

    it('ne consomme pas le jeton au rendu serveur', () => {
      ouvrirLeLien('server');

      expect(auditServiceMock.confirmer).not.toHaveBeenCalled();
    });

    it('ne confirme rien quand la page s ouvre sans jeton', () => {
      TestBed.createComponent(GrowthAuditComponent).detectChanges();

      expect(auditServiceMock.confirmer).not.toHaveBeenCalled();
    });
  });

  for (const { localeId, chemin } of [
    { localeId: 'en-GB', chemin: '/growth-audit' },
    { localeId: 'fr', chemin: '/en/growth-audit' },
  ]) {
    it(`envoie avec la demande d audit la langue de la page, sans sa région (LOCALE_ID ${localeId}, ${chemin})`, async () => {
      TestBed.overrideProvider(LOCALE_ID, { useValue: localeId });
      const fixture = await aLaPage(chemin, () => TestBed.createComponent(GrowthAuditComponent));

      remplirEtSoumettre(fixture.componentInstance, true);

      expect(auditServiceMock.submit.calls.mostRecent().args[0].locale).toBe('en');
    });
  }

  function soumettreEtDiffuser(event: AuditStreamEvent, auditId: string) {
    const fixture = TestBed.createComponent(GrowthAuditComponent);
    auditServiceMock.submit.and.returnValue(of(buildAuditCreateResponse({ auditId })));
    auditServiceMock.stream.and.returnValue(of<AuditStreamEvent>(event));

    remplirEtSoumettre(fixture.componentInstance, true);
    fixture.detectChanges();

    return {
      component: fixture.componentInstance,
      root: fixture.nativeElement as HTMLElement,
    };
  }

  it('affiche l URL en cours et les dernieres pages terminees pendant l analyse des pages', () => {
    const { component, root } = soumettreEtDiffuser(
      buildAuditProgressEvent({
        auditId: 'audit-1',
        progress: 40,
        step: 'Analyse des pages',
        details: {
          phase: 'technical_pages',
          iaTask: 'technical_scan',
          iaSubTask: 'scan',
          done: 2,
          total: 10,
          currentUrl: 'https://example.com/pricing',
          recentCompletedUrls: ['https://example.com/', 'https://example.com/about'],
        },
      }),
      'audit-1',
    );

    expect(component.auditCurrentUrl).toBe('https://example.com/pricing');
    expect(component.auditRecentCompletedUrls).toEqual([
      'https://example.com/',
      'https://example.com/about',
    ]);
    const content = root.textContent as string;
    expect(content).toContain('URL en cours');
    expect(content).toContain('https://example.com/pricing');
  });

  it('affiche la section annoncée par l évènement sans altérer les statuts reçus', () => {
    const statutsRecus = { summary: 'completed' as const };
    const { component, root } = soumettreEtDiffuser(
      buildAuditProgressEvent({
        auditId: 'audit-3',
        progress: 80,
        step: 'Recap IA des pages',
        details: {
          phase: 'synthesis',
          iaTask: 'synthesis',
          iaSubTask: 'prioritySection',
          done: 2,
          total: 5,
          sectionStatuses: statutsRecus,
          section: 'prioritySection',
          sectionStatus: 'started',
        },
      }),
      'audit-3',
    );

    expect(component.auditIaTask).toBe('Synthèse IA');
    expect(root.textContent).toContain('Résumé: completed');
    expect(root.textContent).toContain('Priorités: started');
    expect(statutsRecus).toEqual({ summary: 'completed' });
  });

  it('n affiche ni URL ni section pour une synthese sans section', () => {
    const { component } = soumettreEtDiffuser(
      buildAuditProgressEvent({
        auditId: 'audit-2',
        progress: 45,
        step: 'Analyse des pages',
        details: {
          phase: 'synthesis',
          iaTask: 'synthesis',
          iaSubTask: 'summary',
          done: 3,
          total: 10,
        },
      }),
      'audit-2',
    );

    expect(component.auditStep).toContain('(3/10)');
    expect(component.auditCurrentUrl).toBe('');
    expect(component.auditSectionBadges).toEqual([]);
  });

  it('renders client report section when event contains clientReport', () => {
    const clientReport = buildClientReport();

    const { component, root } = soumettreEtDiffuser(
      buildAuditCompletedEvent({
        auditId: 'audit-42',
        summaryText: 'Résumé legacy',
        clientReport,
      }),
      'audit-42',
    );

    expect(component.clientReport).toEqual(clientReport);
    expect(root.querySelector('app-audit-client-report-section')).toBeTruthy();
  });

  it('falls back to legacy summary when clientReport is absent', () => {
    const { component, root } = soumettreEtDiffuser(
      buildAuditCompletedEvent({
        auditId: 'audit-43',
        summaryText: 'Résumé de votre audit',
        pillarScores: { seo: 80 },
      }),
      'audit-43',
    );

    expect(component.clientReport).toBeNull();
    expect(root.querySelector('app-audit-client-report-section')).toBeNull();
    expect(root.textContent).toContain('Résumé de votre audit');
  });

  describe('bornes et grammaires du back sur la demande d audit', () => {
    function monterLeFormulaire(): ComponentFixture<GrowthAuditComponent> {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      fixture.detectChanges();
      return fixture;
    }

    it('borne le nom du site entre 2 et 200 caractères', async () => {
      const fixture = monterLeFormulaire();

      expect(await erreursApresSaisie(fixture, '#websiteName', 'a')).toEqual({
        minlength: { requiredLength: 2, actualLength: 1 },
      });
      expect(texteDuBlocDuChamp(fixture, '#websiteName', 'form')).toContain(
        'Ce champ doit contenir au moins 2 caractères.',
      );
      expect(await erreursApresSaisie(fixture, '#websiteName', 'a'.repeat(201))).toEqual({
        maxlength: { requiredLength: 200, actualLength: 201 },
      });
      expect(await erreursApresSaisie(fixture, '#websiteName', 'ab')).toBeNull();
    });

    it('juge le nom du site rogné et compté en caractères, comme le back', async () => {
      const fixture = monterLeFormulaire();
      const unCaractere = { minlength: { requiredLength: 2, actualLength: 1 } };

      expect(await erreursApresSaisie(fixture, '#websiteName', ' a')).toEqual(unCaractere);
      expect(
        await erreursApresSaisie(fixture, '#websiteName', String.fromCodePoint(0x1f600)),
      ).toEqual(unCaractere);
      expect(await erreursApresSaisie(fixture, '#websiteName', '   ')).toEqual({ required: true });
    });

    it('refuse un contact par email que le back refuse, et le borne entre 6 et 200 caractères', async () => {
      const fixture = monterLeFormulaire();

      expect(await erreursApresSaisie(fixture, '#contactValue', 'jean@gmail')).toEqual({
        email: true,
      });
      expect(
        Object.keys((await erreursApresSaisie(fixture, '#contactValue', 'a@b.c')) ?? {}),
      ).toEqual(jasmine.arrayWithExactContents(['email', 'minlength']));
      const adresseDe201 = `${'a'.repeat(15)}@${'b'.repeat(60)}.${'c'.repeat(60)}.${'d'.repeat(60)}.fr`;
      expect(await erreursApresSaisie(fixture, '#contactValue', adresseDe201)).toEqual({
        maxlength: { requiredLength: 200, actualLength: 201 },
      });
      expect(await erreursApresSaisie(fixture, '#contactValue', 'jean@exemple.fr')).toBeNull();
    });

    it('refuse un contact par téléphone que le back refuse, et le dit sous le champ', async () => {
      const fixture = monterLeFormulaire();
      fixture.componentInstance.handleMethodChange('PHONE');
      fixture.detectChanges();

      expect(await erreursApresSaisie(fixture, '#contactValue', '06 98 a0 32 82')).toEqual({
        phone: true,
      });
      expect(texteDuBlocDuChamp(fixture, '#contactValue', 'div')).toContain(
        'Merci d’entrer un numéro de téléphone valide.',
      );
      expect(await erreursApresSaisie(fixture, '#contactValue', '06 98 50 32 82')).toBeNull();
    });
  });

  it('bascule le moyen de contact au fil de la case du téléphone', () => {
    const fixture = TestBed.createComponent(GrowthAuditComponent);
    fixture.detectChanges();
    const bascule = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[type="checkbox"]:not([name="rgpdConsent"])',
    );

    bascule?.click();
    const apresLaCoche = fixture.componentInstance.auditFormState.contactMethod;
    bascule?.click();

    expect([apresLaCoche, fixture.componentInstance.auditFormState.contactMethod]).toEqual([
      'PHONE',
      'EMAIL',
    ]);
  });

  describe('fin et interruption de l audit', () => {
    function soumettreSansFlux(): GrowthAuditComponent {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      auditServiceMock.stream.and.returnValue(throwError(() => new Error('flux coupe')));
      remplirEtSoumettre(fixture.componentInstance, true);
      return fixture.componentInstance;
    }

    it('vide le formulaire une fois la demande envoyee', () => {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      const form = buildValidForm();
      fixture.componentInstance.auditFormState = {
        websiteName: 'https://example.com',
        contactMethod: 'PHONE',
        contactValue: '0698503282',
      };
      fixture.componentInstance.rgpdConsent = true;

      fixture.componentInstance.submit(form);

      const vierge = fixture.componentInstance.auditFormState;
      expect(vierge).toEqual({
        website: '',
        websiteName: '',
        contactMethod: 'EMAIL',
        contactValue: '',
      });
      expect(fixture.componentInstance.rgpdConsent).toBeFalse();
      expect(form.resetForm).toHaveBeenCalledWith(vierge);
    });

    it('envoie la durée de chaque saisie, mesurée sur l horloge monotone, sans heure de début', () => {
      expect(
        champsAntiRobotDeChaqueSaisie(
          GrowthAuditComponent,
          (composant) => remplirEtSoumettre(composant, true),
          auditServiceMock.submit,
        ),
      ).toEqual(SAISIES_MESUREES);
    });

    for (const [cas, evenement, message] of [
      [
        'le message générique d un audit échoué',
        buildAuditFailedEvent(),
        'Le diagnostic a échoué.',
      ],
      [
        'la connexion interrompue sur un délai dépassé',
        buildAuditTimeoutEvent(),
        'Connexion interrompue pendant le diagnostic. Rechargez la page pour vérifier le résultat.',
      ],
    ] as const) {
      it(`affiche ${cas}, efface la chronologie, sans relire le résumé ni rouvrir le flux`, () => {
        const { component } = soumettreEtDiffuser(evenement, 'audit-5');

        expect(component.isAuditRunning).toBeFalse();
        expect(component.errorMessage).toBe(message);
        expect(component.auditSectionBadges).toEqual([]);
        expect(auditServiceMock.stream).toHaveBeenCalledTimes(1);
        expect(auditServiceMock.getSummary).not.toHaveBeenCalled();
      });
    }

    it('reprend un audit termine depuis le resume quand le flux tombe', () => {
      auditServiceMock.getSummary.and.returnValue(
        of(buildAuditSummaryResponse({ ready: true, status: 'COMPLETED', progress: 100 })),
      );

      const component = soumettreSansFlux();

      expect(component.auditProgress).toBe(100);
      expect(component.auditStep).toBe('Diagnostic terminé');
      expect(component.isAuditRunning).toBeFalse();
      expect(component.errorMessage).toBeUndefined();
    });

    it('signale l echec lu dans le resume quand le flux tombe', () => {
      auditServiceMock.getSummary.and.returnValue(
        of(buildAuditSummaryResponse({ status: 'FAILED' })),
      );

      const component = soumettreSansFlux();

      expect(component.isAuditRunning).toBeFalse();
      expect(component.errorMessage).toBe('Le diagnostic a échoué.');
    });

    it('rouvre le flux trois fois avant de declarer la connexion perdue', () => {
      const component = soumettreSansFlux();

      expect(auditServiceMock.stream).toHaveBeenCalledTimes(4);
      expect(component.isAuditRunning).toBeFalse();
      expect(component.errorMessage).toContain('Connexion interrompue pendant l');
    });

    it('signale un resume illisible quand le flux tombe', () => {
      auditServiceMock.getSummary.and.returnValue(throwError(() => new Error('503')));

      const component = soumettreSansFlux();

      expect(component.isAuditRunning).toBeFalse();
      expect(component.errorMessage).toContain('Impossible de récupérer le résumé');
    });
  });

  describe('refus de la demande d audit', () => {
    for (const [cas, erreur, statut, attendu] of [
      [
        'un refus du DTO, de l anti-robot ou un audit du site lui-même (400)',
        refusDuBack(400, 'Self-audit is not allowed for domain "asilidesign.fr".'),
        400,
        'La demande n’a pas été acceptée\u00a0: vérifiez l’adresse du site et votre moyen de contact.',
      ],
      [
        'la limite horaire (429)',
        refusDuBack(429, 'ThrottlerException: Too Many Requests'),
        429,
        'Trop de tentatives en peu de temps\u00a0: réessayez plus tard.',
      ],
      [
        'un back injoignable',
        new HttpErrorResponse({ status: 0, url: 'https://asilidesign.fr' }),
        0,
        "Impossible d'envoyer la demande. Réessayez dans un instant.",
      ],
    ] as const) {
      it(`dit ${cas} par un message localisé et rend le bouton (${statut})`, () => {
        const fixture = TestBed.createComponent(GrowthAuditComponent);
        auditServiceMock.submit.and.returnValue(throwError(() => erreur));

        remplirEtSoumettre(fixture.componentInstance, true);
        fixture.detectChanges();

        expect(fixture.componentInstance.errorMessage).toBe(attendu);
        expect(fixture.componentInstance.isSubmitting).toBeFalse();
      });
    }

    it('lance l audit sur toute réponse 2xx porteuse d un identifiant', () => {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      auditServiceMock.submit.and.returnValue(of(buildAuditCreateResponse({ auditId: 'a-2xx' })));

      remplirEtSoumettre(fixture.componentInstance, true);

      expect(fixture.componentInstance.errorMessage).toBeUndefined();
      expect(fixture.componentInstance.auditId).toBe('a-2xx');
      expect(auditServiceMock.stream).toHaveBeenCalledWith('a-2xx');
    });
  });

  describe('JUR-2 — un envoi refusé à l écran ne touche pas au diagnostic en cours', () => {
    for (const { manque, accord, valide } of [
      { manque: 'accord', accord: false, valide: true },
      { manque: 'champ', accord: true, valide: false },
    ]) {
      it(`${manque} manquant : suivi, rapport et confirmation restent`, () => {
        const flux = new Subject<AuditStreamEvent>();
        auditServiceMock.stream.and.returnValue(flux);
        const component = TestBed.createComponent(GrowthAuditComponent).componentInstance;
        remplirEtSoumettre(component, true);
        const confirmation = component.successMessage;
        const rapport = buildClientReport();
        const resume = buildAuditSummaryResponse();
        component.clientReport = rapport;
        component.auditSummary = resume;
        component.rgpdConsent = accord;

        component.submit(jasmine.createSpyObj<NgForm>('NgForm', ['resetForm'], { valid: valide }));

        expect(auditServiceMock.submit).toHaveBeenCalledTimes(1);
        expect(confirmation).toBeTruthy();
        expect(component.successMessage).toBe(confirmation);
        expect(component.clientReport).toBe(rapport);
        expect(component.auditSummary).toBe(resume);
        expect(flux.observed).toBeTrue();
      });
    }
  });

  describe('P0.4 — consentement RGPD obligatoire', () => {
    it('bloque la soumission si rgpdConsent est false', () => {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      const component = fixture.componentInstance;

      remplirEtSoumettre(component, false);
      fixture.detectChanges();

      expect(auditServiceMock.submit).not.toHaveBeenCalled();
      expect(component.errorMessage).toBe(component.formLabels.rgpdError);
    });

    it('laisse passer la soumission si rgpdConsent est true', () => {
      const fixture = TestBed.createComponent(GrowthAuditComponent);
      const component = fixture.componentInstance;
      auditServiceMock.submit.and.returnValue(
        of(buildAuditCreateResponse({ auditId: 'audit-ok' })),
      );

      remplirEtSoumettre(component, true);
      fixture.detectChanges();

      expect(auditServiceMock.submit).toHaveBeenCalledTimes(1);
      expect(component.errorMessage).toBeUndefined();
    });

    it('annonce le consentement manquant une seule fois, par une alerte', () => {
      const fixture = TestBed.createComponent(GrowthAuditComponent);

      remplirEtSoumettre(fixture.componentInstance, false);
      fixture.detectChanges();

      expect(annonces(fixture.nativeElement, 'alert')).toEqual([
        fixture.componentInstance.formLabels.rgpdError,
      ]);
    });

    it('annonce la demande reçue par un statut', () => {
      auditServiceMock.submit.and.returnValue(
        of(
          buildAuditCreateResponse({ status: 'UNCONFIRMED', heuresDeValiditeDeLaConfirmation: 48 }),
        ),
      );
      const fixture = TestBed.createComponent(GrowthAuditComponent);

      remplirEtSoumettre(fixture.componentInstance, true);
      fixture.detectChanges();

      expect(annonces(fixture.nativeElement, 'status')).toContain(
        fixture.componentInstance.successMessage ?? '',
      );
      expect(fixture.componentInstance.successMessage).toContain('valable 48 heures');
    });
  });
});
