import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, fakeAsync } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FORMATIONS_PORT, ReponseLibreRefusee } from '../../../../core/ports/formations.port';
import type {
  FormationsPort,
  MotifRefusReponseLibre,
} from '../../../../core/ports/formations.port';
import { createFormationsPortStub } from '../../../../../testing/factories/formations/formations.factory';
import {
  configurerLHoteDInteraction,
  etatDeLaReflexion,
  garderLaReflexion,
  jusqua,
  monterApresChargement,
} from '../../../../../testing/dom/hote-d-interaction';
import {
  horlogesDeSaisie,
  sousHorlogeArreteeA,
} from '../../../../../testing/environnement/horloge-simulee';
import type { ModeInteraction } from '../mode-interaction';
import {
  clearIdentity,
  readIdentity,
  saveIdentity,
} from '../../../../../cours/runtime/core/participant/identity';
import { ecransPublicsDe } from '../../../../../testing/fixtures/instantane-de-cours';
import { INSTANTANES_DES_COURS_SERVIS } from '../../../../../testing/fixtures/instantanes-des-cours';
import { EnvoisDeSeanceService } from '../../session/activite/envois-de-seance.service';
import { enqueue } from '../../../../../cours/runtime/core/reseau/queue';
import {
  buildReponseLibreEnFile,
  reponsesLibresEnFile,
  viderLaFileDEnvois,
} from '../../../../../testing/factories/formations/queue.factory';
import { presentationDe } from '../../visual/presentation-v2';
import type { ReflectionInteraction } from './slide-reflection.component';
import { SlideReflectionComponent } from './slide-reflection.component';

const cleEtudiante = (): string => readIdentity()?.studentKey ?? '';

const REFLEXION_LIMITEE =
  'Le serveur limite les envois : la réflexion est gardée sur cet appareil et repartira d’elle-même.';

interface ReflexionServie {
  readonly screenId: string;
  readonly promptData: ReflectionInteraction;
}

const REFLEXIONS_SERVIES: readonly ReflexionServie[] = INSTANTANES_DES_COURS_SERVIS.flatMap(
  ([, instantane]) =>
    ecransPublicsDe(instantane).flatMap((ecran) => {
      const presentation = presentationDe(ecran);
      return presentation?.renderer === 'reflection'
        ? [
            {
              screenId: ecran.id,
              promptData: presentation.props['promptData'] as ReflectionInteraction,
            },
          ]
        : [];
    }),
);

@Component({
  standalone: true,
  imports: [SlideReflectionComponent],
  template: ` <app-slide-reflection slug="ia-solopreneurs" interactionId="reflect-1" /> `,
})
class HostComponent {}

describe('SlideReflectionComponent', () => {
  let formations: jasmine.SpyObj<FormationsPort>;

  beforeEach(() => {
    viderLaFileDEnvois();
    clearIdentity();
    saveIdentity({ prenom: 'Anais', nom: 'Rivet', email: 'anais@example.com' });
    formations = createFormationsPortStub();
    configurerLHoteDInteraction(
      HostComponent,
      {
        'reflect-1': {
          scroll: [
            {
              type: 'reflection',
              question: 'Quelle tâche aimerais-tu déléguer à une IA ?',
              placeholder: 'Ex: relances email',
            },
          ],
        },
      },
      [{ provide: FORMATIONS_PORT, useValue: formations }],
    );
  });

  function racine(fixture: ComponentFixture<unknown>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function monterEnSeance(
    mode: ModeInteraction,
    sessionId: string | null,
    reflexion: ReflexionServie = {
      screenId: 'ecran-1',
      promptData: {
        id: 'reflexion-1',
        type: 'reflection',
        question: 'Pourquoi comparer les bases ?',
      },
    },
  ): ComponentFixture<SlideReflectionComponent> {
    const fixture = TestBed.createComponent(SlideReflectionComponent);
    fixture.componentRef.setInput('promptData', reflexion.promptData);
    fixture.componentRef.setInput('screenId', reflexion.screenId);
    fixture.componentRef.setInput('sessionId', sessionId);
    fixture.componentRef.setInput('jeton', 'jeton-1');
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    return fixture;
  }

  it('rend prompt et textarea', fakeAsync(() => {
    const fixture = monterApresChargement(HostComponent);
    expect(racine(fixture).querySelector('.slide-reflection__prompt')?.textContent).toContain(
      'Quelle tâche',
    );
    expect(racine(fixture).querySelector('textarea')).toBeTruthy();
  }));

  it('sans seance, se presente en apercu : rien n est envoye, rien ne reste en attente', fakeAsync(() => {
    const fixture = monterApresChargement(HostComponent);

    expect(racine(fixture).querySelector('[data-testid="slide-reflection-apercu"]')).not.toBeNull();
    expect(racine(fixture).querySelector('.slide-reflection__save')).toBeNull();
    expect(racine(fixture).textContent).not.toContain('en attente');
    expect(formations.enregistrerReponseLibre).not.toHaveBeenCalled();
  }));

  it('T9 · ouvre le raisonnement attendu une fois la réflexion révélée, et rien avant', () => {
    const fixture = monterEnSeance('seance', 'session-1');
    const debrief = (): HTMLDetailsElement | null =>
      racine(fixture).querySelector('[data-testid="slide-reflection-debrief"]');

    expect(debrief()).toBeNull();

    fixture.componentRef.setInput('debrief', {
      attendu: 'Un montant et un taux, sur deux dates.',
      suite: 'Nommez toujours le dénominateur.',
    });
    fixture.detectChanges();

    expect(debrief()?.open).toBeTrue();
    expect(debrief()?.textContent).toContain('Un montant et un taux, sur deux dates.');
    expect(debrief()?.textContent).toContain('Nommez toujours le dénominateur.');
  });

  it('en projection, montre la consigne sans zone de saisie', () => {
    const fixture = monterEnSeance('projection', null);

    expect(racine(fixture).textContent).toContain('Pourquoi comparer les bases ?');
    expect(racine(fixture).querySelector('textarea')).toBeNull();
    expect(racine(fixture).querySelector('.slide-reflection__save')).toBeNull();
    expect(
      racine(fixture).querySelector('[data-testid="slide-reflection-projection"]'),
    ).not.toBeNull();
  });

  describe('durée de réponse envoyée à la séance', () => {
    const horloge = sousHorlogeArreteeA(new Date('2026-10-16T08:00:00Z'));

    function dureeEnvoyee(avantLEnvoi: () => void): number | undefined {
      const envoyer = spyOn(TestBed.inject(EnvoisDeSeanceService), 'envoyer').and.resolveTo(
        'enregistre',
      );
      const fixture = monterEnSeance('seance', 'seance-duree');
      avantLEnvoi();

      garderLaReflexion(fixture, 'Comparer les bases.');
      return envoyer.calls.mostRecent()?.args[2].dureeMs;
    }

    it('mesure le temps écoulé depuis l affichage de la réflexion', () => {
      expect(dureeEnvoyee(() => jasmine.clock().tick(4200))).toBe(4200);
    });

    it('envoie la durée écoulée quand l horloge recule de plus que cette durée avant l envoi', () => {
      expect(
        dureeEnvoyee(() => {
          jasmine.clock().tick(300);
          horloge.reculerDe(1000);
        }),
      ).toBe(300);
    });
  });

  describe('etats de l envoi en seance', () => {
    const CLE = (sessionId: string): string => `${cleEtudiante()}:${sessionId}:ecran-1:reflexion-1`;

    function clesEnAttente(sessionId: string): string[] {
      return reponsesLibresEnFile(sessionId, cleEtudiante()).map(
        (envoi) => `${envoi.studentKey}:${envoi.sessionId}:${envoi.screenId}:${envoi.questionId}`,
      );
    }

    it('annonce l enregistrement quand le serveur accepte', async () => {
      const fixture = monterEnSeance('seance', `seance-ok-${Date.now()}`);

      garderLaReflexion(fixture, 'Comparer les bases.');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'enregistre');

      expect(racine(fixture).textContent).toContain('Réflexion enregistrée');
    });

    function zone(fixture: ComponentFixture<unknown>): HTMLTextAreaElement | null {
      return racine(fixture).querySelector('textarea');
    }

    function attendreFigee(fixture: ComponentFixture<unknown>, texte: string): void {
      expect(zone(fixture)?.value).toBe(texte);
      expect(zone(fixture)?.readOnly).toBeTrue();
      expect(racine(fixture).querySelector('.slide-reflection__save')).toBeNull();
    }

    it('garde la réflexion enregistrée affichée en lecture seule, sans bouton', async () => {
      const fixture = monterEnSeance('seance', `seance-figee-${Date.now()}`);

      garderLaReflexion(fixture, '  Comparer les bases.  ');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'enregistre');

      attendreFigee(fixture, 'Comparer les bases.');
    });

    function modifier(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
      return racine(fixture).querySelector('[data-testid="slide-reflection-modifier"]');
    }

    it('OUV-1 · « Modifier ma réflexion » rouvre la zone sur le texte envoyé, « Garder cette réflexion » le remplace', async () => {
      const sessionId = `seance-modifiee-${Date.now()}`;
      const fixture = monterEnSeance('seance', sessionId);
      garderLaReflexion(fixture, 'Je divise par 200.');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'enregistre');

      expect(modifier(fixture)?.textContent?.trim()).toBe('Modifier ma réflexion');
      modifier(fixture)?.click();
      fixture.detectChanges();

      expect(zone(fixture)?.readOnly).toBeFalse();
      expect(zone(fixture)?.value).toBe('Je divise par 200.');
      expect(modifier(fixture)).toBeNull();

      garderLaReflexion(fixture, '  Je divise par 400.  ');
      await jusqua(fixture, () => zone(fixture)?.readOnly === true);

      expect(formations.enregistrerReponseLibre.calls.mostRecent().args[2].response).toBe(
        'Je divise par 400.',
      );
      attendreFigee(fixture, 'Je divise par 400.');
      expect(modifier(fixture)).not.toBeNull();
    });

    it('OUV-1 · quitter l écran sans garder rend la zone en lecture seule sur le texte gardé', async () => {
      const sessionId = `seance-abandon-${Date.now()}`;
      const premiere = monterEnSeance('seance', sessionId);
      garderLaReflexion(premiere, 'Je divise par 200.');
      await jusqua(premiere, () => etatDeLaReflexion(premiere) === 'enregistre');
      modifier(premiere)?.click();
      premiere.detectChanges();
      const brouillon = zone(premiere) as HTMLTextAreaElement;
      brouillon.value = 'Non gardé.';
      brouillon.dispatchEvent(new Event('input'));
      premiere.destroy();

      attendreFigee(monterEnSeance('seance', sessionId), 'Je divise par 200.');
      expect(formations.enregistrerReponseLibre).toHaveBeenCalledTimes(1);
    });

    it('retrouve la réflexion gardée, figée, après un retour sur l écran', async () => {
      const sessionId = `seance-retour-${Date.now()}`;
      const premiere = monterEnSeance('seance', sessionId);
      garderLaReflexion(premiere, 'Comparer les bases.');
      await jusqua(premiere, () => etatDeLaReflexion(premiere) === 'enregistre');
      premiere.destroy();

      const retour = monterEnSeance('seance', sessionId);

      attendreFigee(retour, 'Comparer les bases.');
    });

    it('retrouve la réflexion gardée, figée, après un rechargement, depuis l état servi', () => {
      const sessionId = `seance-rechargee-${Date.now()}`;
      TestBed.inject(EnvoisDeSeanceService).restaurer(sessionId, [
        { activityId: 'reflexion-1', response: 'Gardée avant le rechargement.' },
      ]);

      const fixture = monterEnSeance('seance', sessionId);

      attendreFigee(fixture, 'Gardée avant le rechargement.');
    });

    it('hors ligne, fige aussi la réflexion gardée en file', async () => {
      formations.enregistrerReponseLibre.and.returnValue(
        throwError(() => new ReponseLibreRefusee('reseau', 0)),
      );
      const fixture = monterEnSeance('seance', `seance-figee-hors-ligne-${Date.now()}`);

      garderLaReflexion(fixture, 'Envoyée plus tard.');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'attente_reseau');

      attendreFigee(fixture, 'Envoyée plus tard.');
    });

    describe('sur les réflexions des cours servis', () => {
      it('trouve des réflexions dans les cours servis', () => {
        expect(REFLEXIONS_SERVIES.length).toBeGreaterThan(0);
      });

      for (const reflexion of REFLEXIONS_SERVIES) {
        it(`${reflexion.screenId} : fige la réflexion gardée et la rend après un retour sur l écran`, async () => {
          const sessionId = `seance-${reflexion.screenId}-${Date.now()}`;
          const premiere = monterEnSeance('seance', sessionId, reflexion);
          garderLaReflexion(premiere, 'Ma réflexion.');
          await jusqua(premiere, () => etatDeLaReflexion(premiere) === 'enregistre');

          attendreFigee(premiere, 'Ma réflexion.');
          premiere.destroy();
          attendreFigee(monterEnSeance('seance', sessionId, reflexion), 'Ma réflexion.');
        });
      }
    });

    it('laisse la réflexion modifiable et le bouton présent après un échec d enregistrement', async () => {
      formations.enregistrerReponseLibre.and.returnValue(
        throwError(() => new ReponseLibreRefusee('refusee', 400)),
      );
      const fixture = monterEnSeance('seance', `seance-echec-${Date.now()}`);

      garderLaReflexion(fixture, 'À renvoyer.');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'echec');

      expect(zone(fixture)?.readOnly).toBeFalse();
      expect(racine(fixture).querySelector('.slide-reflection__save')).not.toBeNull();
    });

    async function garderMalgreLeRefus(
      sessionId: string,
      refus: ReponseLibreRefusee,
      texte: string,
      etatAttendu: string,
    ): Promise<ReturnType<typeof monterEnSeance>> {
      formations.enregistrerReponseLibre.and.returnValue(throwError(() => refus));
      const fixture = monterEnSeance('seance', sessionId);

      garderLaReflexion(fixture, texte);
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === etatAttendu);
      return fixture;
    }

    it('hors ligne, garde la reflexion en file et attend le reseau, puis l envoie a son retour', async () => {
      const sessionId = `seance-reseau-${Date.now()}`;
      const fixture = await garderMalgreLeRefus(
        sessionId,
        new ReponseLibreRefusee('reseau', 0),
        'Envoyée plus tard.',
        'attente_reseau',
      );

      expect(racine(fixture).textContent).toContain('En attente de réseau');
      expect(racine(fixture).textContent).not.toContain('Échec');
      expect(clesEnAttente(sessionId)).toEqual([CLE(sessionId)]);

      formations.enregistrerReponseLibre.and.returnValue(of({ status: 'enregistre' }));
      window.dispatchEvent(new Event('online'));
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'enregistre');

      expect(clesEnAttente(sessionId)).toEqual([]);
    });

    it('limitee par la cadence du serveur, fige la reflexion en file et dit qu elle repartira seule, pas le reseau', async () => {
      const sessionId = `seance-limite-${Date.now()}`;
      const fixture = await garderMalgreLeRefus(
        sessionId,
        new ReponseLibreRefusee('reseau', 429, { minutes: 2 }),
        'Envoyée après l attente.',
        'attente_limite',
      );

      expect(
        racine(fixture)
          .querySelector('[data-testid="slide-reflection-etat"]')
          ?.textContent?.replace(/\s+/g, ' ')
          .trim(),
      ).toBe(REFLEXION_LIMITEE);
      attendreFigee(fixture, 'Envoyée après l attente.');
      expect(clesEnAttente(sessionId)).toEqual([CLE(sessionId)]);
    });

    function garderSurEcranNonServi(sessionId: string): Promise<ReturnType<typeof monterEnSeance>> {
      return garderMalgreLeRefus(
        sessionId,
        new ReponseLibreRefusee('ecran-non-servi', 404),
        'Trop tôt pour cet écran.',
        'ecran_non_servi',
      );
    }

    it('annonce le depart quand la reflexion gardee part depuis un autre relais', async () => {
      const sessionId = `seance-depart-ailleurs-${Date.now()}`;
      const fixture = await garderSurEcranNonServi(sessionId);

      formations.enregistrerReponseLibre.and.returnValue(of({ status: 'enregistre' }));
      await TestBed.inject(EnvoisDeSeanceService).reprendre(sessionId, 'jeton-1');
      await jusqua(fixture, () => etatDeLaReflexion(fixture) === 'enregistre');

      expect(etatDeLaReflexion(fixture)).toBe('enregistre');
      expect(clesEnAttente(sessionId)).toEqual([]);
    });

    it('sur un ecran pas encore servi, l annonce et garde la reflexion en file', async () => {
      const sessionId = `seance-ecran-non-servi-${Date.now()}`;
      const fixture = await garderSurEcranNonServi(sessionId);

      expect(racine(fixture).textContent).toContain('pas encore ouvert');
      expect(clesEnAttente(sessionId)).toEqual([CLE(sessionId)]);
    });

    const REFUS: readonly (readonly [MotifRefusReponseLibre, number, string, string])[] = [
      ['seance-terminee', 409, 'seance_terminee', 'La séance est terminée'],
      ['seance-non-demarree', 409, 'seance_non_demarree', 'pas encore démarré'],
      ['refusee', 400, 'echec', 'Échec'],
    ];

    for (const [motif, statut, attendu, message] of REFUS) {
      it(`sur un refus ${motif}, l annonce et retire la reflexion de la file`, async () => {
        const sessionId = `seance-${motif}-${Date.now()}`;
        enqueue(buildReponseLibreEnFile({ sessionId, studentKey: cleEtudiante() }));
        const fixture = await garderMalgreLeRefus(
          sessionId,
          new ReponseLibreRefusee(motif, statut),
          'Refusée par le serveur.',
          attendu,
        );

        expect(etatDeLaReflexion(fixture)).toBe(attendu);
        expect(racine(fixture).textContent).toContain(message);
        expect(clesEnAttente(sessionId)).toEqual([]);
      });
    }
  });

  it('en seance, envoie la reflexion au serveur avec l ecran et l activite', () => {
    const fixture = monterEnSeance('seance', 'seance-envoi');

    garderLaReflexion(fixture, '  On compare des parts de totaux différents.  ');

    expect(formations.enregistrerReponseLibre).toHaveBeenCalledOnceWith(
      'seance-envoi',
      'jeton-1',
      jasmine.objectContaining({
        screenId: 'ecran-1',
        activityId: 'reflexion-1',
        response: 'On compare des parts de totaux différents.',
      }),
    );
    expect(racine(fixture).querySelector('[data-testid="slide-reflection-apercu"]')).toBeNull();
  });

  it('en seance, envoie la duree de reflexion mesuree sur l horloge monotone quand l horloge du poste recule', () => {
    const horloges = horlogesDeSaisie();
    const fixture = monterEnSeance('seance', 'seance-duree');

    horloges.saisirPendant(20_000);
    garderLaReflexion(fixture, 'Une réflexion mesurée.');

    expect(formations.enregistrerReponseLibre).toHaveBeenCalledOnceWith(
      'seance-duree',
      'jeton-1',
      jasmine.objectContaining({ dureeMs: 20_000 }),
    );
  });
});
