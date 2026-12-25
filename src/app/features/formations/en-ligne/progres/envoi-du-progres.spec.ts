import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import QUESTIONS_SERVIES from '../../../../../../contrat/hypotheses-servies.gen.json';
import type { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { refusDuBack } from '../../../../../testing/factories/serveur/probleme-http.factory';
import {
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe, type Issue } from '../../../../../testing/formations/hypotheses-montees';
import {
  poserDansLaPage,
  refaireDansLaPage,
} from '../../../../../testing/formations/repondre-dans-la-page';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../../../core/ports/atelier.port';
import { cleDuProgres } from '../reprise/progres';

const FORMATION = 'prompt-grand-public';
const [HYPOTHESE] = hypothesesDe(FORMATION);
const ETAPE = '/#etape-2';
const BILAN = '/#etape-10';

const compter = (): ReturnType<typeof createAtelierPortStub>['compter'] =>
  (TestBed.inject(ATELIER_PORT) as ReturnType<typeof createAtelierPortStub>).compter;

async function posee(issue: Issue): Promise<EtapesMontees> {
  const montees = await etapesMontees(FORMATION, ETAPE);
  await poserDansLaPage(montees, HYPOTHESE, issue);
  return montees;
}

async function refaite(avant: Issue, apres: Issue): Promise<EtapesMontees> {
  const montees = await posee(avant);
  await refaireDansLaPage(montees, HYPOTHESE, apres);
  return montees;
}

describe('MES-1 · deux oui ou non, une seule fois', () => {
  for (const [avant, apres] of [
    ['faux', 'juste'],
    ['juste', 'faux'],
    ['juste', 'juste'],
  ] as const) {
    it(`hypothèse ${avant}, cas refait ${apres} → un seul envoi, ces deux réponses et la question`, async () => {
      await refaite(avant, apres);

      expect(compter()).toHaveBeenCalledOnceWith(FORMATION, {
        question: 'expert',
        avant: avant === 'juste',
        apres: apres === 'juste',
      });
    });
  }

  it('hypothèse sans cas refait → aucun envoi', async () => {
    await posee('faux');

    expect(compter()).not.toHaveBeenCalled();
  });

  it('refaire faux, réessai juste, puis « Refaire ce cas » → un seul envoi, le premier essai', async () => {
    const montees = await refaite('faux', 'faux');
    await montees.presser('Réessayer');
    await refaireDansLaPage(montees, HYPOTHESE, 'faux');
    await montees.aller(BILAN);
    montees.etape().querySelector<HTMLAnchorElement>('.points a')?.click();
    await montees.reposer();
    await montees.presser('Refaire ce cas');
    await refaireDansLaPage(montees, HYPOTHESE, 'juste');

    expect(compter()).toHaveBeenCalledOnceWith(FORMATION, {
      question: 'expert',
      avant: false,
      apres: false,
    });
  });

  it('la réponse est gardée avant de partir', async () => {
    const montees = await posee('faux');
    let garde = '';
    compter().and.callFake(() => {
      garde = localStorage.getItem(cleDuProgres(FORMATION)) ?? '';
      return throwError(() => refusDuBack(500));
    });
    await refaireDansLaPage(montees, HYPOTHESE, 'juste');

    expect(garde).toMatch(/"essais":\[\[\d+\]\]/);
  });

  it('page rechargée après un essai faux → le réessai n’envoie rien', async () => {
    await refaite('faux', 'faux');
    const rouvertes = await etapesRouvertes(FORMATION, ETAPE);
    await rouvertes.presser('Réessayer');
    await refaireDansLaPage(rouvertes, HYPOTHESE, 'juste');

    expect(compter()).not.toHaveBeenCalled();
  });

  it('même cas déjà gardé par un autre onglet → aucun second envoi', async () => {
    await refaite('faux', 'juste');
    const garde = localStorage.getItem(cleDuProgres(FORMATION)) ?? '';
    localStorage.clear();
    const second = await etapesRouvertes(FORMATION, ETAPE);
    await poserDansLaPage(second, HYPOTHESE, 'faux');
    localStorage.setItem(cleDuProgres(FORMATION), garde);
    await refaireDansLaPage(second, HYPOTHESE, 'juste');

    expect(compter()).not.toHaveBeenCalled();
  });

  for (const statut of [0, 429, 500]) {
    it(`envoi refusé (${statut}) → le résultat s’affiche, sans alerte ni nouvel essai`, async () => {
      const montees = await posee('faux');
      compter().and.returnValue(throwError(() => refusDuBack(statut)));
      await refaireDansLaPage(montees, HYPOTHESE, 'juste');

      expect(compter()).toHaveBeenCalledTimes(1);
      expect(montees.etape().querySelector('.refaire__verdict')?.textContent).toContain('Bien vu');
      expect(
        [...montees.etape().querySelectorAll('[role="alert"]')].map(
          ({ textContent }) => textContent,
        ),
      ).toEqual(['', '']);
    });
  }

  it('« Tout effacer », puis le cas refait de nouveau → un nouvel envoi', async () => {
    const montees = await refaite('faux', 'juste');
    await montees.aller(BILAN);
    await montees.presser('Tout effacer');
    await montees.aller(ETAPE);
    await poserDansLaPage(montees, HYPOTHESE, 'juste');
    await refaireDansLaPage(montees, HYPOTHESE, 'juste');

    expect(
      compter()
        .calls.allArgs()
        .map(([, cas]) => cas.avant),
    ).toEqual([false, true]);
  });

  it('les questions du site sont exactement celles que le serveur compte, formation par formation', () => {
    const servies = Object.fromEntries(
      Object.entries(QUESTIONS_SERVIES).map(([slug, questions]) => [
        slug,
        new Set(Object.keys(questions)),
      ]),
    );
    const posees = Object.fromEntries(
      FORMATIONS_EN_LIGNE.filter(({ slug }) => hypothesesDe(slug).length > 0).map(({ slug }) => [
        slug,
        new Set(hypothesesDe(slug).map(({ pratique }): string => pratique)),
      ]),
    );

    expect(posees).toEqual(servies);
  });
});
