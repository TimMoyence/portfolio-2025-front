import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { buildEcranQuestionnaire } from '../../../../testing/factories/formations/cours.factory';
import * as seance from '../../../../testing/factories/formations/formations.factory';
import { buildReponseRelue } from '../../../../testing/factories/formations/reponse-relue.factory';
import { type BancEtudiant, entrerEnSeance } from '../../../../testing/seance/banc-etudiant';
import { SlideActivityComponent } from '../../../shared/slides/session/activite/slide-activity.component';
import { identifiantsDesQuestions } from '../../../shared/slides/session/lecture-ecran';

const exercice = buildEcranQuestionnaire({ id: 'exercice', titre: 'Exercice' });
const [QUESTION] = identifiantsDesQuestions(exercice);
const RELU = seance.buildEtatParticipant({
  reponses: [buildReponseRelue({ questionId: QUESTION, correcte: true })],
});

describe('LEC-7 · ses réponses reviennent sans un mot', () => {
  let banc: BancEtudiant;

  const entrer = () =>
    entrerEnSeance(
      { ...seance.buildCoursContent(), ecrans: [exercice] },
      { ecranCourant: 0 },
      (port) => port.lireMonEtat.and.returnValue(throwError(() => new Error('réseau coupé'))),
    );
  const relues = (): boolean =>
    (
      banc.fixture.debugElement.query(By.directive(SlideActivityComponent))
        .componentInstance as SlideActivityComponent
    )
      .retours()
      .get('exercice')
      ?.some(({ kind }) => kind === 'deja-repondu') ?? false;

  const relire = async (): Promise<void> => {
    banc.port.lireMonEtat.and.returnValue(of(RELU));
    await banc.servir({ ecranCourant: 0, revision: 9 });
  };

  it('ne dit rien quand la relecture échoue, puis relit au prochain signal de la séance', async () => {
    banc = await entrer();

    expect(banc.texte('etudiant-reprise-indisponible')).toBeNull();
    expect(
      (banc.fixture.nativeElement as HTMLElement).querySelector('.student-feedback'),
    ).toBeNull();
    expect(relues()).toBeFalse();

    await relire();

    expect(relues()).toBeTrue();
  });

  it('ne relit plus une fois les réponses revenues', async () => {
    banc = await entrer();
    await relire();
    const lectures = banc.port.lireMonEtat.calls.count();

    await banc.servir({ ecranCourant: 0, revision: 10 });

    expect(banc.port.lireMonEtat.calls.count()).toBe(lectures);
  });
});
