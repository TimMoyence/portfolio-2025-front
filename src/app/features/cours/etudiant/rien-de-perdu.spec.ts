import { TestBed } from '@angular/core/testing';
import { NEVER, of, Subject, throwError } from 'rxjs';
import type { EtatParticipant } from '../../../../cours/content/types';
import { readIdentity } from '../../../../cours/runtime/core/participant/identity';
import { type EnvoiReponse, enqueue, pending } from '../../../../cours/runtime/core/reseau/queue';
import { lireMarque } from '../../../../testing/dom/marqueurs-dom';
import { buildEcranQuestionnaire } from '../../../../testing/factories/formations/cours.factory';
import {
  buildBilanDeSeance,
  buildCoursContent,
  buildEtatParticipant,
  buildFichierTelecharge,
  buildRattachement,
} from '../../../../testing/factories/formations/formations.factory';
import {
  buildReponseRelue,
  SANS_RETOUR,
} from '../../../../testing/factories/formations/reponse-relue.factory';
import {
  type BancEtudiant,
  emettreDepuisLEcran,
  entrerEnSeance,
  retoursPoses,
} from '../../../../testing/seance/banc-etudiant';
import { diffuserSurLaVue, stabiliserLaVue } from '../../../../testing/seance/vue-de-seance';
import { deuxImages } from '../../../../testing/texte/deux-images';
import type {
  BilanDeSeance,
  FormationsPort,
  VerdictReponse,
} from '../../../core/ports/formations.port';
import {
  BilanRefuse,
  ReponseLibreRefusee,
  ReponseRefusee,
} from '../../../core/ports/formations.port';
import { EnvoisDeSeanceService } from '../../../shared/slides/session/activite/envois-de-seance.service';
import type { EvenementBrique } from '../../../shared/slides/session/contrat-hote';
import { identifiantsDesQuestions } from '../../../shared/slides/session/lecture-ecran';

const { sessionId } = buildRattachement();
const exercice = buildEcranQuestionnaire({ id: 'exercice' });
const [QUESTION] = identifiantsDesQuestions(exercice);
const SUJET = {
  ...buildCoursContent(),
  ecrans: [buildEcranQuestionnaire({ id: 'accroche' }), exercice],
};
const EXERCICE = 1;
const NON_ENREGISTREE = 'n’a pas été enregistrée';

const REFUS_DE_CLOTURE = () => throwError(() => new ReponseRefusee('seance-terminee', 409));
const SANS_RESEAU = () => throwError(() => new ReponseRefusee('reseau', 0));

const SECOND_ESSAI: EvenementBrique = {
  secondEssai: true,
  valeur: 20,
  questionId: QUESTION,
  kind: 'reponse',
  dureeMs: 10,
  screenId: 'exercice',
};
const PREMIER_ESSAI: EvenementBrique = { ...SECOND_ESSAI, secondEssai: false };
const JUSTE: VerdictReponse = { reussite: true, libelleConfusion: null };

const etatRelu = (secondEssai: { valeur: number; correcte: boolean } | null): EtatParticipant =>
  buildEtatParticipant({
    reponses: [buildReponseRelue({ questionId: QUESTION, correcte: false, secondEssai })],
  });

describe('LEC-8 · aucune réponse perdue sans un mot', () => {
  let banc: BancEtudiant;

  const entrer = async (
    etat: Parameters<typeof entrerEnSeance>[1] = { ecranCourant: EXERCICE },
    regler?: (port: jasmine.SpyObj<FormationsPort>) => void,
  ): Promise<void> => {
    banc = await entrerEnSeance(SUJET, { modeRythme: 'pilote', ...etat }, regler);
    banc.port.lireBilan.and.returnValue(of(buildBilanDeSeance()));
    banc.port.telechargerBilan.and.returnValue(of(buildFichierTelecharge()));
  };
  const poser = async (): Promise<void> => {
    await stabiliserLaVue(banc.fixture);
    banc.fixture.detectChanges();
  };
  const clore = (): Promise<void> => banc.servir({ etat: 'terminee' }).then(poser);
  const garder = (nature: EnvoiReponse['nature'], questionId: string): void =>
    enqueue({
      nature,
      sessionId,
      studentKey: readIdentity()?.studentKey ?? '',
      screenId: 'exercice',
      questionId,
      valeur: 'Je pense que…',
      dureeMs: 1,
      horodatage: '',
    });
  const refuserUneReflexionQuittee = async (questionSuivante?: string): Promise<void> => {
    garder('libre', 'reflexion-1');
    if (questionSuivante !== undefined) {
      garder('reponse', questionSuivante);
    }
    banc.port.enregistrerReponseLibre.and.returnValue(
      throwError(() => new ReponseLibreRefusee('phase-fermee', 409)),
    );
    window.dispatchEvent(new Event('online'));
    await poser();
  };
  const envoyerLaReflexionB = (envois: EnvoisDeSeanceService): Promise<unknown> =>
    envois.envoyer(sessionId, 'jeton-1', {
      screenId: 'exercice',
      activityId: 'reflexion-1',
      response: 'B',
      dureeMs: 1,
    });
  const quitterUneReflexionRefusee = async (): Promise<void> => {
    await entrer({ ecranCourant: 0 });
    await refuserUneReflexionQuittee();
  };
  const refus = (): string | null => banc.texte('etudiant-reponse-refusee');

  afterEach(() => banc.fixture.destroy());

  const REFUSES_A_LA_CLOTURE: readonly (readonly [string, EvenementBrique])[] = [
    [
      'la tentative d énigme',
      {
        kind: 'tentative',
        screenId: 'exercice',
        parcoursId: 'coffre',
        enigmeId: 'enigme-1',
        reponse: '12',
        dureeMs: 1,
      },
    ],
    [
      'le texte de défi',
      { kind: 'defi', screenId: 'exercice', defiId: 'defi-1', texte: 'Mon idée', dureeMs: 1 },
    ],
  ];

  for (const [nom, evenement] of REFUSES_A_LA_CLOTURE) {
    it(`dit au bilan que ${nom} est arrivé après la clôture`, async () => {
      await entrer();
      banc.port.tenterEnigme.and.callFake(REFUS_DE_CLOTURE);
      banc.port.envoyerDefi.and.callFake(REFUS_DE_CLOTURE);
      await emettreDepuisLEcran(banc, evenement);

      await clore();

      expect(refus()).toContain(NON_ENREGISTREE);
    });
  }

  it('dit la réflexion refusée depuis la file quand son écran n est plus affiché', async () => {
    await quitterUneReflexionRefusee();

    expect(pending()).toEqual([]);
    expect(refus()).toContain(NON_ENREGISTREE);
  });

  it('garde le message de perte quand un envoi en vol aboutit après la clôture', async () => {
    await entrer();
    const enVol = new Subject<VerdictReponse>();
    banc.port.repondre.and.returnValue(enVol);
    const emission = emettreDepuisLEcran(banc, PREMIER_ESSAI);
    garder('libre', 'reflexion-1');
    diffuserSurLaVue(banc.flux, banc.fixture, { etat: 'terminee' });

    enVol.next(JUSTE);
    enVol.complete();
    await emission;
    await poser();

    expect(refus()).toContain(NON_ENREGISTREE);
  });

  it('dit la clôture même sous un ancien refus', async () => {
    await quitterUneReflexionRefusee();
    garder('reponse', QUESTION);

    await clore();

    expect(refus()).toContain('Séance terminée');
  });

  for (const nature of ['reponse', 'libre'] as const) {
    it(`place passée sur un autre poste : dit la perte sans promettre d envoi (${nature})`, async () => {
      await entrer();
      garder(nature, QUESTION);

      banc.flux.diffuserFin('revoque');
      await poser();

      expect(refus()).toContain(NON_ENREGISTREE);
      expect(banc.texte('etudiant-reflexion-en-attente')).toBeNull();
      expect(pending()).toEqual([]);
    });
  }

  it('garde le message d une réflexion refusée quand l envoi suivant de la file réussit', async () => {
    await entrer({ ecranCourant: 0 });
    banc.port.repondre.and.returnValue(of(JUSTE));
    await refuserUneReflexionQuittee('autre-question');

    expect(banc.port.repondre).toHaveBeenCalled();
    expect(refus()).toContain(NON_ENREGISTREE);
  });

  it('retire le message de perte quand l étudiant envoie une nouvelle réponse', async () => {
    await quitterUneReflexionRefusee();
    await banc.servir({ modeRythme: 'pilote', ecranCourant: EXERCICE });
    banc.port.repondre.and.returnValue(of(JUSTE));

    await emettreDepuisLEcran(banc, PREMIER_ESSAI);

    expect(refus()).toBeNull();
  });

  for (const [raison, motif, statut] of [
    ['revoque', 'refusee', 401],
    ['evince', 'evince', 403],
  ] as const) {
    it(`dit la réponse refusée juste avant la fin « ${raison} »`, async () => {
      await entrer();
      banc.port.repondre.and.returnValue(throwError(() => new ReponseRefusee(motif, statut)));
      await emettreDepuisLEcran(banc, PREMIER_ESSAI);

      banc.flux.diffuserFin(raison);
      await poser();

      expect(refus()).toContain(NON_ENREGISTREE);
    });
  }

  for (const [issue, attendu] of [
    ['réussit', null],
    ['échoue', jasmine.stringContaining(NON_ENREGISTREE)],
  ] as const) {
    it(`attend l issue de l envoi en vol à la clôture : il ${issue}`, async () => {
      await entrer();
      const enVol = new Subject<VerdictReponse>();
      banc.port.repondre.and.returnValue(enVol);
      garder('reponse', QUESTION);
      diffuserSurLaVue(banc.flux, banc.fixture, { modeRythme: 'pilote', ecranCourant: EXERCICE });
      await deuxImages();
      diffuserSurLaVue(banc.flux, banc.fixture, { etat: 'terminee' });

      if (issue === 'réussit') {
        enVol.next(JUSTE);
        enVol.complete();
      } else {
        enVol.error(new ReponseRefusee('reseau', 0));
      }
      await deuxImages();
      await poser();

      expect(refus()).toEqual(attendu);
      expect(pending()).toEqual([]);
    });
  }

  it('ne laisse pas un état relu trop tôt remplacer la réflexion qui vient de partir', async () => {
    await entrer(undefined, (port) => port.lireMonEtat.and.callFake(SANS_RESEAU));
    const avec = (response: string): EtatParticipant =>
      buildEtatParticipant({ reponsesLibres: [{ activityId: 'reflexion-1', response }] });
    const ancien = new Subject<EtatParticipant>();
    banc.port.lireMonEtat.and.returnValues(ancien, of(avec('B')));
    const servi = banc.servir({ modeRythme: 'pilote', ecranCourant: EXERCICE });
    await deuxImages();
    const envois = TestBed.inject(EnvoisDeSeanceService);
    await envoyerLaReflexionB(envois);

    ancien.next(avec('A'));
    ancien.complete();
    await servi;
    await poser();

    expect(envois.texteGarde(sessionId, 'reflexion-1')).toBe('B');
  });

  it('ne laisse pas un état relu trop tôt effacer le second essai', async () => {
    await entrer(undefined, (port) => port.lireMonEtat.and.callFake(SANS_RESEAU));
    banc.port.reprendre.and.callFake(SANS_RESEAU);
    await emettreDepuisLEcran(banc, SECOND_ESSAI);
    const ancien = new Subject<EtatParticipant>();
    banc.port.lireMonEtat.and.returnValues(ancien, of(etatRelu({ valeur: 20, correcte: true })));
    banc.port.reprendre.and.returnValue(
      of({
        reussite: true,
        libelleConfusion: null,
        correction: { ...SANS_RETOUR, secondEssaiOuvert: false },
      }),
    );

    const servi = banc.servir({ modeRythme: 'pilote', ecranCourant: EXERCICE });
    await deuxImages();
    ancien.next(etatRelu(null));
    ancien.complete();
    await servi;
    await poser();

    expect(
      retoursPoses(banc, 'exercice')
        .filter(({ kind }) => kind === 'verdict-reponse')
        .at(-1),
    ).toEqual(
      jasmine.objectContaining({
        correction: jasmine.objectContaining({ secondEssaiJuste: true }),
      }),
    );
  });

  it('garde la réflexion en file quand l état relu porte l ancienne', async () => {
    await entrer();
    const envois = TestBed.inject(EnvoisDeSeanceService);
    banc.port.enregistrerReponseLibre.and.returnValue(
      throwError(() => new ReponseLibreRefusee('ecran-non-servi', 409)),
    );
    await envoyerLaReflexionB(envois);

    envois.restaurer(sessionId, [{ activityId: 'reflexion-1', response: 'A' }]);

    expect(envois.texteGarde(sessionId, 'reflexion-1')).toBe('B');
  });

  it('ne donne pas le PDF d avant la clôture sous un bilan relu', async () => {
    await entrer({ ecranCourant: EXERCICE, modeRythme: 'libre' });
    await banc.cliquer('etudiant-suivant');
    await poser();

    expect(lireMarque(banc.fixture, 'bilan-telecharger')).not.toBeNull();

    banc.port.telechargerBilan.and.returnValue(NEVER);
    await clore();

    expect(lireMarque(banc.fixture, 'bilan-avertissement')).not.toBeNull();
    expect(lireMarque(banc.fixture, 'bilan-telecharger')).toBeNull();
  });

  it('n affiche pas un bilan arrivé après l annonce d effacement', async () => {
    await entrer();
    const enRoute = new Subject<BilanDeSeance>();
    banc.port.lireBilan.and.returnValue(enRoute);
    banc.port.telechargerBilan.and.returnValue(throwError(() => new BilanRefuse('effacee', 404)));
    await clore();

    enRoute.next(buildBilanDeSeance());
    enRoute.complete();
    await poser();

    expect(banc.texte('bilan-refus')).toContain('effacée');
    expect(lireMarque(banc.fixture, 'bilan-avertissement')).toBeNull();
  });
});
