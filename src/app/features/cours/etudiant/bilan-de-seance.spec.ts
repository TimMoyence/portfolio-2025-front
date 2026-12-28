import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { CoursContent } from '../../../../cours/content/types';
import { readIdentity } from '../../../../cours/runtime/core/participant/identity';
import { enqueue, pending } from '../../../../cours/runtime/core/reseau/queue';
import { lireMarque } from '../../../../testing/dom/marqueurs-dom';
import { buildEcranQuestionnaire } from '../../../../testing/factories/formations/cours.factory';
import {
  buildBilanDeSeance,
  buildCoursContent,
  buildFichierTelecharge,
  buildQuestionDuBilan,
  buildRattachement,
} from '../../../../testing/factories/formations/formations.factory';
import { type BancEtudiant, entrerEnSeance } from '../../../../testing/seance/banc-etudiant';
import { idsDesEcransMontes, stabiliserLaVue } from '../../../../testing/seance/vue-de-seance';
import { BilanRefuse, ReponseLibreRefusee } from '../../../core/ports/formations.port';
import { CoursEtudiantComponent } from './cours-etudiant.component';

const { sessionId, jeton } = buildRattachement();
const SUJET: CoursContent = {
  ...buildCoursContent(),
  ecrans: ['accroche', 'exercice', 'fiche-memo'].map((id) => buildEcranQuestionnaire({ id })),
};
const FICHE_MEMO = SUJET.ecrans.length - 1;

const PDF = buildFichierTelecharge({
  nom: 'bilan-de-seance.pdf',
  contenu: new Blob(['%PDF'], { type: 'application/pdf' }),
});
const A_REVOIR = buildQuestionDuBilan({
  questionId: 'fausse',
  enonce: 'Quelle est la hausse globale ?',
  calcul: '1,1 × 1,2 = 1,32',
  bonneReponse: '32 %',
  lecon: 'Les hausses se multiplient',
});
const BILAN = buildBilanDeSeance({
  acquis: ['un', 'deux', 'trois', 'quatre'].map((questionId) =>
    buildQuestionDuBilan({
      questionId,
      mention: questionId === 'quatre' ? 'repris au second essai' : null,
    }),
  ),
  aRevoir: [A_REVOIR],
});
const EN_ATTENTE = buildBilanDeSeance({
  aVenir: [buildQuestionDuBilan({ ...A_REVOIR, calcul: null, bonneReponse: null, lecon: null })],
});

const RESEAU = () => throwError(() => new BilanRefuse('indisponible', 0));
const EFFACEE = () => throwError(() => new BilanRefuse('effacee', 404));

describe('LEC-5 · il repart avec son bilan', () => {
  let banc: BancEtudiant;
  let telecharges: string[];

  const entrer = async (rang: number, modeRythme: 'pilote' | 'libre' = 'pilote') => {
    banc = await entrerEnSeance(SUJET, { ecranCourant: rang, modeRythme });
    banc.port.lireBilan.and.returnValue(of(BILAN));
    banc.port.telechargerBilan.and.returnValue(of(PDF));
  };
  const poser = async (): Promise<void> => {
    await banc.fixture.whenStable();
    banc.fixture.detectChanges();
  };
  const clore = async (): Promise<void> => {
    await banc.servir({ etat: 'terminee' });
    await poser();
  };
  const cliquer = async (marque: string): Promise<void> => {
    await banc.cliquer(marque);
    await poser();
  };
  const rubrique = (nom: string): string[] =>
    [
      ...(lireMarque(banc.fixture, `bilan-${nom}`)?.querySelectorAll(
        '[data-testid="bilan-question"]',
      ) ?? []),
    ].map(({ textContent }) => textContent?.replace(/\s+/gu, ' ').trim() ?? '');

  beforeEach(() => {
    telecharges = [];
    spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) {
      telecharges.push(this.download);
    });
  });

  it('passe au bilan quand la séance se clôt pendant un écran : acquis, puis à revoir avec calcul et leçon', async () => {
    await entrer(1);

    await clore();

    expect(idsDesEcransMontes(banc.fixture)).toEqual([]);
    expect(rubrique('acquis').length).toBe(4);
    expect(rubrique('acquis')[3]).toContain('repris au second essai');
    expect(rubrique('a-revoir').length).toBe(1);
    for (const morceau of [
      A_REVOIR.enonce,
      A_REVOIR.calcul,
      A_REVOIR.bonneReponse,
      A_REVOIR.lecon,
    ]) {
      expect(rubrique('a-revoir')[0]).toContain(morceau ?? '');
    }
    expect(banc.texte('bilan-avertissement')).toContain(
      'Téléchargez-le maintenant\u00a0: il disparaît quand vous quittez cette page',
    );
    expect(banc.port.lireBilan).toHaveBeenCalledOnceWith(sessionId, jeton);
  });

  it('donne le PDF déjà chargé, même après l effacement de la séance', async () => {
    await entrer(1);
    await clore();
    banc.port.telechargerBilan.and.callFake(EFFACEE);
    banc.port.lireBilan.and.callFake(EFFACEE);

    await cliquer('bilan-telecharger');

    expect(telecharges).toEqual(['bilan-de-seance.pdf']);
    expect(banc.port.telechargerBilan).toHaveBeenCalledOnceWith(sessionId, jeton);
  });

  it('laisse sur la fiche mémo en rythme piloté, jusqu à la clôture', async () => {
    await entrer(FICHE_MEMO);

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['fiche-memo']);
    expect(banc.texte('etudiant-suivant')).toBeNull();
    expect(banc.port.lireBilan).not.toHaveBeenCalled();
  });

  const attendreLAllerRetour = async (): Promise<void> => {
    await cliquer('etudiant-suivant');

    expect(rubrique('acquis').length).toBe(4);
    expect(banc.texte('etudiant-suivant')).toBeNull();

    await cliquer('etudiant-precedent');

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['fiche-memo']);
  };

  it('ouvre le bilan par « Écran suivant » depuis la fiche mémo en rythme libre, et en revient', async () => {
    await entrer(FICHE_MEMO, 'libre');

    await attendreLAllerRetour();
  });

  it('revient du bilan à la fiche mémo quand l intervalle libre ne contient qu elle', async () => {
    await entrer(FICHE_MEMO, 'libre');
    await banc.servir({
      modeRythme: 'libre',
      ecranCourant: FICHE_MEMO,
      intervalleLibre: { premier: FICHE_MEMO, dernier: FICHE_MEMO },
    });

    await attendreLAllerRetour();
  });

  it('quitte le bilan quand le formateur reprend la main', async () => {
    await entrer(FICHE_MEMO, 'libre');
    await cliquer('etudiant-suivant');

    await banc.servir({ modeRythme: 'pilote', ecranCourant: 1 });

    expect(idsDesEcransMontes(banc.fixture)).toEqual(['exercice']);
  });

  it('relit à la clôture un bilan ouvert avant elle, corrections comprises', async () => {
    await entrer(FICHE_MEMO, 'libre');
    banc.port.lireBilan.and.returnValue(of(EN_ATTENTE));
    await cliquer('etudiant-suivant');

    expect(rubrique('a-venir').length).toBe(1);

    banc.port.lireBilan.and.returnValue(of(BILAN));
    await clore();

    expect(rubrique('a-venir')).toEqual([]);
    expect(rubrique('a-revoir')[0]).toContain('1,1 × 1,2 = 1,32');
    expect(banc.port.telechargerBilan).toHaveBeenCalledTimes(2);
  });

  it('propose « Réessayer » quand le bilan ne se charge pas, jamais un bilan vide', async () => {
    await entrer(1);
    banc.port.lireBilan.and.callFake(RESEAU);
    await clore();

    expect(banc.texte('bilan-refus')).toContain('n’a pas pu être chargé');
    expect(lireMarque(banc.fixture, 'bilan-acquis')).toBeNull();
    expect(lireMarque(banc.fixture, 'bilan-telecharger')).toBeNull();

    banc.port.lireBilan.and.returnValue(of(BILAN));
    await cliquer('bilan-reessayer');

    expect(banc.texte('bilan-refus')).toBeNull();
    expect(rubrique('acquis').length).toBe(4);
  });

  it('propose « Réessayer » quand seul le PDF manque, sans cacher le bilan', async () => {
    await entrer(1);
    banc.port.telechargerBilan.and.callFake(RESEAU);
    await clore();

    expect(rubrique('acquis').length).toBe(4);
    expect(lireMarque(banc.fixture, 'bilan-telecharger')).toBeNull();

    banc.port.telechargerBilan.and.returnValue(of(PDF));
    await cliquer('bilan-reessayer');
    await cliquer('bilan-telecharger');

    expect(telecharges).toEqual(['bilan-de-seance.pdf']);
  });

  it('dit que la séance est effacée à une page revenue trop tard', async () => {
    await entrer(1);
    banc.port.lireBilan.and.callFake(EFFACEE);

    banc.flux.diffuserStatut({ etat: 'refuse', statut: 404 });
    await stabiliserLaVue(banc.fixture);
    await poser();

    expect(banc.texte('bilan-refus')).toContain('Cette séance est terminée et effacée');
    expect(lireMarque(banc.fixture, 'bilan-reessayer')).toBeNull();
    expect(lireMarque(banc.fixture, 'etudiant-acces-perdu')).toBeNull();
    expect(readIdentity()).toBeNull();
  });

  it('retire de la file, à la clôture, la réponse jamais partie, et le dit', async () => {
    await entrer(1);
    enqueue({
      nature: 'reponse',
      sessionId,
      studentKey: readIdentity()?.studentKey ?? '',
      questionId: 'exercice',
      valeur: 12,
      dureeMs: 1,
      horodatage: '',
    });

    await clore();

    expect(pending()).toEqual([]);
    expect(banc.texte('etudiant-reponse-refusee')).toContain('n’a pas été enregistrée');
    expect(rubrique('acquis').length).toBe(4);
  });

  it('dit la réflexion refusée avant que le flux annonce la clôture', async () => {
    await entrer(1);
    enqueue({
      nature: 'libre',
      sessionId,
      studentKey: readIdentity()?.studentKey ?? '',
      screenId: 'exercice',
      questionId: 'reflexion-1',
      valeur: 'Je pense que…',
      dureeMs: 1,
      horodatage: '',
    });
    banc.port.enregistrerReponseLibre.and.returnValue(
      throwError(() => new ReponseLibreRefusee('seance-terminee', 409)),
    );
    window.dispatchEvent(new Event('online'));
    await stabiliserLaVue(banc.fixture);

    expect(pending()).toEqual([]);

    await clore();

    expect(banc.texte('etudiant-reponse-refusee')).toContain('n’a pas été enregistrée');
  });

  it('ne garde pas un ancien bilan sous le message d effacement', async () => {
    await entrer(FICHE_MEMO, 'libre');
    await cliquer('etudiant-suivant');
    banc.port.lireBilan.and.callFake(EFFACEE);
    banc.port.telechargerBilan.and.callFake(EFFACEE);

    await clore();

    expect(banc.texte('bilan-refus')).toContain('effacée');
    expect(rubrique('acquis')).toEqual([]);
    expect(lireMarque(banc.fixture, 'bilan-avertissement')).toBeNull();
  });

  for (const [raison, marque] of [
    ['evince', 'etudiant-evince'],
    ['revoque', 'etudiant-poste-libere'],
  ] as const) {
    it(`garde le message existant sans bilan quand le poste est « ${raison} »`, async () => {
      await entrer(1);

      banc.flux.diffuserFin(raison);
      await stabiliserLaVue(banc.fixture);

      expect(lireMarque(banc.fixture, marque)).not.toBeNull();
      expect(lireMarque(banc.fixture, 'etudiant-bilan')).toBeNull();
      expect(banc.port.lireBilan).not.toHaveBeenCalled();
    });
  }

  it('ne garde rien sur l appareil : page rechargée, le formulaire d entrée revient', async () => {
    await entrer(1);
    await clore();

    expect(Object.entries({ ...localStorage })).toEqual([]);
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(A_REVOIR.enonce);

    banc.fixture.destroy();
    const rechargee = TestBed.createComponent(CoursEtudiantComponent);
    rechargee.detectChanges();

    expect(lireMarque(rechargee, 'etudiant-entree')).not.toBeNull();
    expect(lireMarque(rechargee, 'etudiant-bilan')).toBeNull();
  });
});
