import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { type FormationsPort, ReponseLibreRefusee } from '../../../../core/ports/formations.port';
import { attendreQue } from '../../../../../testing/briques/briques-montees';
import { ecransPublicsB2_01 } from '../../../../../testing/fixtures/instantanes/b2/instantane-b2-01';
import { ecranNomme } from '../../../../../testing/page/montage-d-instantane';
import { poserLesEntrees } from '../../../../../testing/page/montage-page';
import {
  directDuPilotage,
  preparerLePosteEtudiant,
} from '../../../../../testing/seance/poste-etudiant';
import { EnvoisDeSeanceService } from '../../session/activite/envois-de-seance.service';
import { SlideActivityComponent } from '../../session/activite/slide-activity.component';
import { presentationDe } from '../../visual/presentation-v2';
import type { ReflectionInteraction } from './slide-reflection.component';

type Fixture = ComponentFixture<SlideActivityComponent>;

const REFLEXION = ecranNomme(ecransPublicsB2_01(), 'B2-01-A1-08-QUESTION-DE-GESTION');
const ACTIVITE =
  (presentationDe(REFLEXION)?.props['promptData'] as ReflectionInteraction | undefined)?.id ?? '';
const GARDE = 'Je divise par 200.';
const MODIFIEE = 'Je divise par 400.';

describe('la réflexion gardée se modifie jusqu’à la correction', () => {
  let formations: jasmine.SpyObj<FormationsPort>;

  beforeEach(() => {
    formations = preparerLePosteEtudiant();
  });

  const racine = (fixture: Fixture): HTMLElement => fixture.nativeElement as HTMLElement;
  const zone = (fixture: Fixture): HTMLTextAreaElement =>
    racine(fixture).querySelector('textarea') as HTMLTextAreaElement;
  const bouton = (fixture: Fixture, selecteur: string): HTMLButtonElement | null =>
    racine(fixture).querySelector(selecteur);
  const modifier = (fixture: Fixture): HTMLButtonElement | null =>
    bouton(fixture, '[data-testid="slide-reflection-modifier"]');
  const etat = (fixture: Fixture): string | null =>
    racine(fixture)
      .querySelector('[data-testid="slide-reflection-etat"]')
      ?.getAttribute('data-etat') ?? null;

  function monter(seance: string): Fixture {
    const sessionId = `${seance}-${Date.now()}`;
    TestBed.inject(EnvoisDeSeanceService).restaurer(sessionId, [
      { activityId: ACTIVITE, response: GARDE },
    ]);
    return poserLesEntrees(TestBed.createComponent(SlideActivityComponent), {
      slide: REFLEXION,
      role: 'etudiant',
      sessionId,
      direct: directDuPilotage(false),
    });
  }

  function monterEnModification(seance: string): Fixture {
    const fixture = monter(seance);
    modifier(fixture)?.click();
    fixture.detectChanges();
    zone(fixture).value = MODIFIEE;
    zone(fixture).dispatchEvent(new Event('input'));
    fixture.detectChanges();
    return fixture;
  }

  function reveler(fixture: Fixture): void {
    fixture.componentRef.setInput('direct', directDuPilotage(true));
    fixture.detectChanges();
  }

  it('trouve la réflexion et son activité dans le cours servi', () => {
    expect(ACTIVITE).not.toBe('');
  });

  it('OUV-1 · ne dit pas « Réflexion enregistrée. » pendant la modification', () => {
    const fixture = monterEnModification('seance-modification');

    expect(etat(fixture)).not.toBe('enregistre');
    expect(racine(fixture).textContent).not.toContain('Réflexion enregistrée.');
  });

  it('OUV-3 · aucun Modifier sur un écran révélé, même sans raisonnement attendu', () => {
    const fixture = monter('seance-revele');

    expect(modifier(fixture)).not.toBeNull();

    reveler(fixture);

    expect(modifier(fixture)).toBeNull();
    expect(zone(fixture).readOnly).toBeTrue();
    expect(zone(fixture).value).toBe(GARDE);
  });

  it('OUV-3 · une révélation pendant la modification abandonne le texte non envoyé', () => {
    const fixture = monterEnModification('seance-revele-en-cours');

    reveler(fixture);

    expect(zone(fixture).readOnly).toBeTrue();
    expect(zone(fixture).value).toBe(GARDE);
    expect(bouton(fixture, '.slide-reflection__save')).toBeNull();
    expect(racine(fixture).textContent).toContain(
      'Correction révélée\u00a0: le formateur lit la réponse envoyée.',
    );
    expect(formations.enregistrerReponseLibre).not.toHaveBeenCalled();
  });

  const REFUS: readonly (readonly [string, ReponseLibreRefusee, string])[] = [
    [
      'séance terminée',
      new ReponseLibreRefusee('seance-terminee', 409),
      'La séance est terminée\u00a0: le formateur lit la réponse envoyée.',
    ],
    [
      'écran révélé',
      new ReponseLibreRefusee('phase-fermee', 409),
      'Correction révélée\u00a0: le formateur lit la réponse envoyée.',
    ],
    [
      'autre cause',
      new ReponseLibreRefusee('refusee', 400),
      'Modification refusée\u00a0: le formateur lit la réponse envoyée.',
    ],
  ];

  for (const [nom, refus, message] of REFUS) {
    it(`OUV-4 · ${nom} : lecture seule sur le texte envoyé, cause nommée, sans nouvelle tentative`, async () => {
      const fixture = monterEnModification(`seance-refus-${refus.motif}`);
      formations.enregistrerReponseLibre.and.returnValue(throwError(() => refus));

      bouton(fixture, '.slide-reflection__save')?.click();
      await attendreQue(fixture, () => zone(fixture).readOnly, 'zone figée après le refus');

      expect(zone(fixture).value).toBe(GARDE);
      expect(racine(fixture).textContent).toContain(message);
      expect(bouton(fixture, '.slide-reflection__save')).toBeNull();
      expect(modifier(fixture)).toBeNull();
      expect(racine(fixture).textContent).not.toContain('Réflexion enregistrée.');
    });
  }

  it('OUV-5 · « Garder » ne renvoie rien tant que l envoi précédent est en vol', () => {
    const fixture = monterEnModification('seance-en-vol');
    formations.enregistrerReponseLibre.and.returnValue(new Subject<never>());

    bouton(fixture, '.slide-reflection__save')?.click();
    fixture.detectChanges();
    bouton(fixture, '.slide-reflection__save')?.click();
    fixture.detectChanges();

    expect(formations.enregistrerReponseLibre).toHaveBeenCalledTimes(1);
    expect(bouton(fixture, '.slide-reflection__save')?.getAttribute('aria-disabled')).toBe('true');
  });
});
