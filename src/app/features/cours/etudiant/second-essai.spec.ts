import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import type { EcranContent } from '../../../../cours/content/types';
import { pending } from '../../../../cours/runtime/core/reseau/queue';
import { buildEcranQuestionnaire } from '../../../../testing/factories/formations/cours.factory';
import {
  buildCoursContent,
  buildEtatParticipant,
} from '../../../../testing/factories/formations/formations.factory';
import { buildReponseRelue } from '../../../../testing/factories/formations/reponse-relue.factory';
import { type BancEtudiant, entrerEnSeance } from '../../../../testing/seance/banc-etudiant';
import { idsDesEcransMontes, stabiliserLaVue } from '../../../../testing/seance/vue-de-seance';
import type { RetourBrique, VerdictReponse } from '../../../core/ports/formations.port';
import { ReponseRefusee } from '../../../core/ports/formations.port';
import { SlideActivityComponent } from '../../../shared/slides/session/activite/slide-activity.component';
import type { EvenementBrique } from '../../../shared/slides/session/contrat-hote';
import { identifiantsDesQuestions } from '../../../shared/slides/session/lecture-ecran';

const LECON = 'Leçon : le taux d’évolution';
const lecon = buildEcranQuestionnaire({ id: 'lecon', titre: LECON });
const exercice = buildEcranQuestionnaire({ id: 'exercice', titre: 'Exercice' });
const [QUESTION] = identifiantsDesQuestions(exercice);
const leconFermee: EcranContent = {
  ...lecon,
  titre: null,
  type: 'ecran-verrouille',
  donnees: {},
};

const RETOUR = { indice: null, calcul: null, bonneReponse: null, lecon: null };
const OUVERT: VerdictReponse = {
  reussite: false,
  libelleConfusion: 'Indice',
  correction: { ...RETOUR, indice: 'Indice', secondEssaiOuvert: true },
};
const JUSTE_ENSUITE: VerdictReponse = {
  reussite: true,
  libelleConfusion: null,
  correction: { ...RETOUR, secondEssaiOuvert: false, calcul: 'Le calcul', lecon: LECON },
};
const SECOND: EvenementBrique = {
  kind: 'reponse',
  screenId: 'exercice',
  questionId: QUESTION,
  valeur: 20,
  dureeMs: 10,
  secondEssai: true,
};
const PREMIERE: EvenementBrique = { ...SECOND, valeur: 40, secondEssai: false };

describe('LEC-2 · le poste porte le second essai', () => {
  let banc: BancEtudiant;

  const entrer = async (ecranDeLaLecon = lecon): Promise<void> => {
    banc = await entrerEnSeance(
      { ...buildCoursContent(), ecrans: [ecranDeLaLecon, exercice] },
      { modeRythme: 'pilote', ecranCourant: 1 },
    );
    banc.port.repondre.and.returnValue(of(OUVERT));
    banc.port.reprendre.and.returnValue(of(JUSTE_ENSUITE));
  };
  const emettre = async (evenement: EvenementBrique): Promise<void> => {
    banc.fixture.debugElement
      .query(By.directive(SlideActivityComponent))
      .triggerEventHandler('evenement', evenement);
    await stabiliserLaVue(banc.fixture);
  };
  const verdictPose = (): RetourBrique | undefined => {
    const ecran = banc.fixture.debugElement.query(By.directive(SlideActivityComponent))
      .componentInstance as SlideActivityComponent;
    return (ecran.retours().get('exercice') ?? [])
      .filter(({ kind }) => kind === 'verdict-reponse')
      .at(-1);
  };

  afterEach(() => {
    window.dispatchEvent(new Event('online'));
    banc.fixture.destroy();
  });

  it('envoie le second essai à part et garde la première réponse fausse', async () => {
    await entrer();
    await emettre(PREMIERE);
    await emettre(SECOND);

    expect(banc.port.repondre).toHaveBeenCalledTimes(1);
    expect(banc.port.reprendre).toHaveBeenCalledOnceWith('seance-1', 'jeton-1', {
      questionId: QUESTION,
      valeur: 20,
      dureeMs: 10,
    });
    expect(verdictPose()).toEqual(
      jasmine.objectContaining({
        correcte: false,
        correction: jasmine.objectContaining({
          secondEssaiJuste: true,
          calcul: 'Le calcul',
          leconServie: true,
        }),
      }),
    );
  });

  it('garde hors ligne le second essai sous sa propre nature, puis l’envoie une seule fois', async () => {
    await entrer();
    window.dispatchEvent(new Event('offline'));
    await emettre(SECOND);

    expect(pending().map(({ nature }) => nature)).toEqual(['second-essai']);
    expect(banc.port.reprendre).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('online'));
    await banc.servir({ modeRythme: 'pilote', ecranCourant: 1 });
    await banc.servir({ modeRythme: 'pilote', ecranCourant: 1 });

    expect(banc.port.reprendre).toHaveBeenCalledTimes(1);
    expect(banc.port.repondre).not.toHaveBeenCalled();
    expect(pending()).toEqual([]);
  });

  it('LEC-6 · ne repropose pas, au retour sur l’écran, un second essai gardé hors ligne', async () => {
    await entrer();
    await emettre(PREMIERE);
    banc.port.reprendre.and.returnValue(throwError(() => new ReponseRefusee('reseau', 0)));
    await emettre(SECOND);
    await banc.servir({ modeRythme: 'pilote', ecranCourant: 0 });
    await banc.servir({ modeRythme: 'pilote', ecranCourant: 1 });

    expect(verdictPose()).toEqual(
      jasmine.objectContaining({
        correction: jasmine.objectContaining({ secondEssaiOuvert: false }),
      }),
    );
  });

  it('affiche le second essai déjà enregistré quand la réponse du serveur s’était perdue', async () => {
    await entrer();
    banc.port.reprendre.and.returnValue(throwError(() => new ReponseRefusee('deja-repondue', 409)));
    banc.port.lireMonEtat.and.returnValue(
      of(
        buildEtatParticipant({
          reponses: [
            buildReponseRelue({
              questionId: QUESTION,
              correcte: false,
              calcul: 'Le calcul',
              secondEssai: { valeur: 20, correcte: true },
            }),
          ],
        }),
      ),
    );
    await emettre(SECOND);

    expect(verdictPose()).toEqual(
      jasmine.objectContaining({
        correction: jasmine.objectContaining({ secondEssaiJuste: true, calcul: 'Le calcul' }),
      }),
    );
    expect(banc.texte('etudiant-reponse-refusee')).toBeNull();
  });

  it('ouvre la leçon sur place, puis revient à la question', async () => {
    await entrer();
    await emettre({ kind: 'lecon', screenId: 'exercice', titre: LECON });

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['exercice', 'lecon']);
    expect(banc.texte('etudiant-progression')).toBe('2 / 2');

    await banc.cliquer('etudiant-lecon-fermer');

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['exercice']);
  });

  it('n’ouvre pas une leçon que le formateur n’a pas encore servie', async () => {
    await entrer(leconFermee);
    await emettre(PREMIERE);
    banc.port.repondre.and.returnValue(of(JUSTE_ENSUITE));
    await emettre(PREMIERE);
    await emettre({ kind: 'lecon', screenId: 'exercice', titre: LECON });

    expect(verdictPose()).toEqual(
      jasmine.objectContaining({ correction: jasmine.objectContaining({ leconServie: false }) }),
    );
    expect(idsDesEcransMontes(banc.fixture)).toEqual(['exercice']);
  });

  it('ferme la leçon quand le formateur change d’écran', async () => {
    await entrer();
    await emettre({ kind: 'lecon', screenId: 'exercice', titre: LECON });
    await banc.servir({ modeRythme: 'pilote', ecranCourant: 0 });

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['lecon']);
    expect(banc.texte('etudiant-lecon-fermer')).toBeNull();
  });
});
