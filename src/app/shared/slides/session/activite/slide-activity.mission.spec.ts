import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { saisirLeTexte } from '../../../../../testing/briques/banc-de-brique';
import { attendreQue, briqueMontee } from '../../../../../testing/briques/briques-montees';
import {
  buildEcran,
  buildProCasAQuestionsLibres,
} from '../../../../../testing/factories/formations/cours.factory';
import { poserLesEntrees } from '../../../../../testing/page/montage-page';
import {
  type AccuseDeReponseLibre as Accuse,
  directDuPilotage,
  preparerLePosteEtudiant,
} from '../../../../../testing/seance/poste-etudiant';
import type { FormationsPort } from '../../../../core/ports/formations.port';
import type { EvenementBrique } from '../contrat-hote';
import { EnvoisDeSeanceService } from './envois-de-seance.service';
import { SlideActivityComponent } from './slide-activity.component';

type Fixture = ComponentFixture<SlideActivityComponent>;

const MISSION = buildProCasAQuestionsLibres();
const [MESURE, COMPARABLE] = MISSION.questionsLibres ?? [];
const ECRAN = buildEcran({ id: 'b2-01-mission', type: 'fp-pro', donnees: { cas: MISSION } });
const JETON = 'jeton-participant';

describe('OUV-2 · l écran sert à la mission ses textes gardés, ses envois et sa révélation', () => {
  let port: jasmine.SpyObj<FormationsPort>;
  let envois: EnvoisDeSeanceService;

  beforeEach(() => {
    port = preparerLePosteEtudiant();
    envois = TestBed.inject(EnvoisDeSeanceService);
  });

  async function monterLaMissionValidee(sessionId: string) {
    envois.restaurer(sessionId, [
      { activityId: MESURE.id, response: 'Un montant' },
      { activityId: COMPARABLE.id, response: 'Non, la base change' },
    ]);
    const fixture: Fixture = poserLesEntrees(TestBed.createComponent(SlideActivityComponent), {
      slide: ECRAN,
      role: 'etudiant',
      sessionId,
      direct: directDuPilotage(false),
    });
    fixture.componentInstance.evenement.subscribe((evenement: EvenementBrique) => {
      if (evenement.kind === 'libre') {
        void envois.envoyer(sessionId, JETON, evenement);
      }
    });
    const mission = await briqueMontee(fixture, 'fp-pro');
    const racine = mission.shadowRoot as ShadowRoot;
    const cible = (repere: string): HTMLElement | null =>
      racine.querySelector(`[data-testid="${repere}"]`);
    const champs = (): HTMLTextAreaElement[] => [
      ...racine.querySelectorAll<HTMLTextAreaElement>('textarea[data-question]'),
    ];
    return { fixture, cible, champs };
  }

  it('OUV-2 · la mission gardée s’affiche validée, puis sans Modifier une fois révélée', async () => {
    const { fixture, cible, champs } = await monterLaMissionValidee(`seance-mission-${Date.now()}`);

    await attendreQue(fixture, () => cible('modifier') !== null, 'le bouton Modifier');
    expect(champs().map((champ) => champ.value)).toEqual(['Un montant', 'Non, la base change']);
    expect(champs().every((champ) => champ.disabled)).toBeTrue();

    fixture.componentRef.setInput('direct', directDuPilotage(true));
    await attendreQue(fixture, () => cible('modifier') === null, 'la mission révélée');
  });

  it('OUV-4 · la mission ne dit « Réponse enregistrée » qu’une fois chaque renvoi enregistré', async () => {
    const { fixture, cible, champs } = await monterLaMissionValidee(
      `seance-mission-envoi-${Date.now()}`,
    );
    await attendreQue(fixture, () => cible('modifier') !== null, 'le bouton Modifier');
    const accuses = new Subject<Accuse>();
    port.enregistrerReponseLibre.and.returnValue(accuses);

    cible('modifier')?.click();
    saisirLeTexte(champs()[1], 'Oui, à périmètre constant');
    cible('valider')?.click();
    await attendreQue(fixture, () => champs().every((champ) => champ.disabled), 'l envoi');

    expect(cible('retour')?.textContent?.trim()).toBe('');

    accuses.next({ status: 'enregistre' } as Accuse);
    accuses.complete();
    await attendreQue(
      fixture,
      () => cible('retour')?.textContent?.trim() === 'Réponse enregistrée',
      'la réponse enregistrée',
    );
    expect(envois.texteGarde(fixture.componentInstance.sessionId() ?? '', COMPARABLE.id)).toBe(
      'Oui, à périmètre constant',
    );
  });
});
