import { of } from 'rxjs';
import { buildEcranQuestionnaire } from '../../../../testing/factories/formations/cours.factory';
import {
  buildCoursContent,
  buildEtatParticipant,
  buildVerdictProduction,
} from '../../../../testing/factories/formations/formations.factory';
import { buildReponseRelue } from '../../../../testing/factories/formations/reponse-relue.factory';
import {
  type BancEtudiant,
  emettreDepuisLEcran,
  entrerEnSeance,
  retoursPoses,
} from '../../../../testing/seance/banc-etudiant';
import { identifiantsDesQuestions } from '../../../shared/slides/session/lecture-ecran';

const ECRAN = 'exercice';
const exercice = buildEcranQuestionnaire({ id: ECRAN, titre: 'Exercice' });
const [QUESTION] = identifiantsDesQuestions(exercice);
const FEUILLE = { type: 'feuille', cellules: { E2: '=B2*C2' } } as const;
const DETAILS = [{ cle: 'E2', juste: false, libelleConfusion: null }];

describe('FMT-5 · le verdict retenu d’une production', () => {
  let banc: BancEtudiant;

  const genres = (): readonly string[] => retoursPoses(banc, ECRAN).map(({ kind }) => kind);

  afterEach(() => banc.fixture.destroy());

  it('ne se dit pas à l’envoi, puis s’affiche dès que le serveur le sert', async () => {
    banc = await entrerEnSeance(
      { ...buildCoursContent(), ecrans: [exercice] },
      { modeRythme: 'pilote', ecranCourant: 0 },
      (port) =>
        port.envoyerProduction.and.returnValue(
          of(
            buildVerdictProduction({
              correcte: null,
              score: null,
              details: null,
              libelleConfusion: null,
            }),
          ),
        ),
    );

    await emettreDepuisLEcran(banc, {
      kind: 'production',
      screenId: ECRAN,
      questionId: QUESTION,
      valeur: FEUILLE,
      dureeMs: 10,
    });

    expect(banc.port.envoyerProduction).toHaveBeenCalledTimes(1);
    expect(genres()).toEqual([]);

    banc.port.lireMonEtat.and.returnValue(
      of(
        buildEtatParticipant({
          reponses: [
            buildReponseRelue({
              questionId: QUESTION,
              valeur: FEUILLE,
              correcte: false,
              score: 0.5,
              details: DETAILS,
            }),
          ],
        }),
      ),
    );
    await banc.servir({
      modeRythme: 'pilote',
      ecranCourant: 0,
      pilotage: { [ECRAN]: { revele: true } },
    });

    expect(retoursPoses(banc, ECRAN)).toContain(
      jasmine.objectContaining({
        kind: 'verdict-production',
        correcte: false,
        score: 0.5,
        details: DETAILS,
      }),
    );
  });
});
