import { PHASES_DE_VOTE } from '../../../content/types';
import {
  buildVerdictDeReponse,
  buildVoteQuestion,
  metadonnees,
} from '../../../../testing/factories/formations/cours.factory';
import {
  attendreLaSeuleOptionFausse,
  installerBrique,
  noeudsOmbre,
  roleAffiche,
} from '../../../../testing/briques/banc-de-brique';
import { classesOrphelines } from '../../../../testing/briques/classes-briques';
import {
  figerLesHorloges,
  reculerLaPendule,
  UNE_HEURE_MS,
} from '../../../../testing/environnement/horloge-simulee';
import { FpVote } from './FpVote';

const QUESTION = buildVoteQuestion();
const JUMELLE = buildVoteQuestion({
  id: 'Q-CAP-03-JUMELLE',
  enonce: 'Un capital de 2 000 € place a 4 % pendant 10 ans vaut :',
  options: [
    { id: 'j-a', libelle: '2 800 €' },
    { id: 'j-b', libelle: '2 960,49 €' },
  ],
});

const QUESTION_LARGE = buildVoteQuestion({
  id: 'Q-ORDRE-01',
  options: ['f', 'b', 'd', 'a', 'e', 'c'].map((id) => ({ id, libelle: `option ${id}` })),
});

const BONNE_REPONSE = { cible: '1 480,24 €', optionId: 'b' };

function corrigeDe(reponses: Readonly<Record<string, unknown>>): unknown {
  return { type: 'reponses', reponses };
}

const CORRIGE_DU_VOTE = corrigeDe({
  [QUESTION.id]: BONNE_REPONSE,
  [JUMELLE.id]: { cible: '2 960,49 €', optionId: 'j-b' },
});

const DELAI_CLIC_MS = 300;
const ID_JE_NE_SAIS_PAS = '__je_ne_sais_pas__';
const RESULTATS = { total: 12, parOption: { a: 7, b: 4, c: 1 } };
const RESULTATS_JUMELLE = { total: 10, parOption: { 'j-a': 2, 'j-b': 8 } };

function ordreAffiche(element: FpVote): string[] {
  return [...(element.shadowRoot?.querySelectorAll('[data-testid="option"]') ?? [])].map(
    (option) => option.getAttribute('data-option') ?? '',
  );
}

function options(element: FpVote): HTMLButtonElement[] {
  return [...(element.shadowRoot?.querySelectorAll<HTMLButtonElement>('[data-option]') ?? [])];
}

function legende(element: FpVote): string {
  return element.shadowRoot?.querySelector('legend')?.textContent?.trim() ?? '';
}

function marque(element: FpVote, nom: string): Element | null {
  return element.shadowRoot?.querySelector(`[data-testid="${nom}"]`) ?? null;
}

function mesurerDuree(lectureMs: number, rendus: number, reculMs = 0): number | undefined {
  figerLesHorloges('2026-09-11T08:00:00.000Z');
  try {
    const element = document.createElement('fp-vote') as FpVote;
    element.question = QUESTION;
    document.body.appendChild(element);
    const durees: number[] = [];
    element.addEventListener('fp-vote-submit', (evenement) => {
      durees.push((evenement as CustomEvent).detail.dureeMs);
    });
    jasmine.clock().tick(lectureMs);
    reculerLaPendule(reculMs);
    for (let index = 1; index <= rendus; index += 1) {
      element.resultats = { total: index, parOption: { a: index } };
    }
    jasmine.clock().tick(DELAI_CLIC_MS);
    element.shadowRoot?.querySelector<HTMLButtonElement>('[data-testid="option"]')?.click();
    element.remove();
    return durees[0];
  } finally {
    jasmine.clock().uninstall();
  }
}

describe('FpVote', () => {
  let hote: FpVote;

  installerBrique<FpVote>({
    balise: 'fp-vote',
    classe: FpVote,
    poser: (brique) => {
      hote = brique;
      brique.question = QUESTION;
    },
  });

  function presenter(): void {
    hote.setAttribute('data-cours-role', 'presentateur');
  }

  function structure(element: FpVote): string[] {
    return [...(element.shadowRoot?.querySelectorAll('.fp-root *') ?? [])].map(
      (noeud) => `${noeud.localName}.${noeud.className}`,
    );
  }

  it('imprime sur papier les deux questions du vote et leurs options, sans bouton ni suivi', () => {
    hote.questionJumelle = JUMELLE;
    hote.setAttribute('data-papier', '');

    const legendes = [...(hote.shadowRoot?.querySelectorAll('legend') ?? [])].map((element) =>
      element.textContent?.trim(),
    );
    expect(legendes).toEqual([QUESTION.enonce, JUMELLE.enonce]);
    expect(hote.shadowRoot?.textContent).toContain('2 960,49 €');
    expect(hote.shadowRoot?.querySelectorAll('ul.fp-cases').length).toBe(2);
    expect(options(hote)).toEqual([]);
    expect(marque(hote, 'retour')).toBeNull();
  });

  it('affiche toutes les options et une option je ne sais pas pour l etudiant', () => {
    expect(ordreAffiche(hote).length).toBe(3);
    expect(marque(hote, 'je-ne-sais-pas')).toBeTruthy();
  });

  it('montre au presentateur les memes options, desactivees et sans je ne sais pas', () => {
    presenter();

    expect(ordreAffiche(hote)).toEqual(['a', 'b', 'c']);
    expect(legende(hote)).toBe(QUESTION.enonce);
    expect(marque(hote, 'je-ne-sais-pas')).toBeNull();
    expect(marque(hote, 'retour')).toBeNull();
    expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();
  });

  it('pose la meme carte et le meme fieldset d options pour les deux roles', () => {
    const etudiant = structure(hote).filter((noeud) => !noeud.includes('neutre'));
    presenter();
    const presentateur = structure(hote);

    for (const noeud of [
      'div.fp-carte fp-scene',
      'fieldset.fp-vote__options',
      'legend.fp-enonce',
    ]) {
      expect(etudiant).toContain(noeud);
      expect(presentateur).toContain(noeud);
    }
    expect(roleAffiche(hote)).toBe('presentateur');
  });

  it('n emet aucun vote depuis le poste presentateur', () => {
    presenter();
    const emis: unknown[] = [];
    hote.addEventListener('fp-vote-submit', (evenement) => emis.push(evenement));

    options(hote)[0].click();

    expect(emis).toEqual([]);
  });

  it('garde l ordre servi, deja melange par le serveur, sans graine locale', () => {
    hote.setAttribute('seed', '2002');
    hote.question = QUESTION_LARGE;

    expect(ordreAffiche(hote)).toEqual(['f', 'b', 'd', 'a', 'e', 'c']);
  });

  it('emet la valeur choisie avec l identifiant stable de l option', (done) => {
    hote.addEventListener('fp-vote-submit', (event) => {
      expect((event as CustomEvent).detail).toEqual(
        jasmine.objectContaining({ questionId: 'Q-CAP-03', valeur: 'b' }),
      );
      done();
    });
    hote.shadowRoot?.querySelector<HTMLButtonElement>('[data-option="b"]')?.click();
  });

  for (const cas of [
    { nom: 'une reponse instantanee', lecture: 0, rendus: 0, attendu: 300 },
    {
      nom: 'une reponse reflechie coupee par deux rafraichissements',
      lecture: 40000,
      rendus: 2,
      attendu: 40300,
    },
  ]) {
    it(`mesure ${cas.nom} depuis la presentation de la question`, () => {
      expect(mesurerDuree(cas.lecture, cas.rendus)).toBe(cas.attendu);
    });
  }

  it('compte un vote sur le temps reellement ecoule, meme si l horloge du poste recule d une heure', () => {
    const recule = mesurerDuree(6000, 1, UNE_HEURE_MS);

    expect(recule).toBe(6300);
  });

  it('verrouille les options apres le vote et l annonce dans la region live', () => {
    options(hote)[0].click();

    expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();
    expect(marque(hote, 'retour')?.textContent?.trim()).toBe('Réponse enregistrée');
  });

  it('permet de repondre je ne sais pas', (done) => {
    hote.addEventListener('fp-vote-submit', (event) => {
      expect((event as CustomEvent).detail.valeur).toBe(ID_JE_NE_SAIS_PAS);
      done();
    });
    hote.shadowRoot?.querySelector<HTMLButtonElement>('[data-testid="je-ne-sais-pas"]')?.click();
  });

  it('echappe le html injecte dans le libelle d une option', () => {
    const charge = '<img src=x onerror="alert(1)">';
    hote.question = buildVoteQuestion({
      id: 'Q-XSS-01',
      options: [
        { id: 'a', libelle: charge },
        { id: 'b', libelle: 'reponse' },
      ],
    });
    expect(hote.shadowRoot?.querySelector('img')).toBeNull();
    expect(hote.shadowRoot?.querySelector('[data-option="a"]')?.textContent?.trim()).toBe(charge);
  });

  it('ne garde que les champs publics d une question, meme en role presentateur', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.question = {
      ...QUESTION,
      options: QUESTION.options.map((option) => ({ ...option, confusion: 'secret' })),
    };
    expect(JSON.stringify(hote.question)).not.toContain('secret');
  });

  it('garde les metadonnees publiques de la question sans les afficher en badge', () => {
    presenter();

    hote.question = buildVoteQuestion({
      id: 'Q-CAP-04',
      metadonnees: metadonnees({ dureeMinutes: 2, modalite: 'binome' }),
    });

    expect(hote.question?.metadonnees?.modalite).toBe('binome');
    expect(hote.question?.metadonnees?.dureeMinutes).toBe(2);
    expect(marque(hote, 'modalite')).toBeNull();
    expect(marque(hote, 'duree')).toBeNull();
  });

  it('en cours de vote simple, ne projette au presentateur que le decompte', () => {
    presenter();
    hote.resultats = RESULTATS;

    expect(marque(hote, 'decompte')?.textContent).toContain('12');
    expect(marque(hote, 'histogramme')).toBeNull();
  });

  it('projette le decompte dans la marge de la carte, sans lui prendre de hauteur', () => {
    presenter();
    const sansDecompte = hote.getBoundingClientRect().height;
    hote.resultats = RESULTATS;

    const carte = hote.shadowRoot?.querySelector('.fp-carte')?.getBoundingClientRect();
    const decompte = marque(hote, 'decompte')?.getBoundingClientRect();
    const derniere = options(hote).at(-1)?.getBoundingClientRect();

    expect(sansDecompte).toBeGreaterThan(0);
    expect(hote.getBoundingClientRect().height).toBe(sansDecompte);
    expect(decompte?.top).toBeGreaterThanOrEqual(derniere?.bottom ?? Number.POSITIVE_INFINITY);
    expect(decompte?.bottom).toBeLessThanOrEqual(carte?.bottom ?? 0);
  });

  it('projette l histogramme au presentateur une fois le vote clos', () => {
    presenter();
    hote.resultats = RESULTATS;
    hote.cloture = true;

    expect(marque(hote, 'histogramme')?.querySelectorAll('[data-testid="barre"]').length).toBe(4);
    expect(marque(hote, 'decompte')?.textContent).toContain('12');
  });

  for (const role of ['etudiant', 'presentateur'] as const) {
    it(`Q1 · au role ${role}, marque en vert la bonne option sans encadre qui la repete`, () => {
      hote.setAttribute('data-cours-role', role);

      hote.corrige = corrigeDe({ [QUESTION.id]: BONNE_REPONSE });

      expect(marque(hote, 'bonne-reponse')).toBeNull();
      expect(
        hote.shadowRoot?.querySelector('[data-option="b"]')?.getAttribute('data-correction'),
      ).toBe('juste');
      expect(
        hote.shadowRoot?.querySelector('[data-option="a"]')?.hasAttribute('data-correction'),
      ).toBeFalse();
    });
  }

  function projeterLeCorrige(): void {
    presenter();
    hote.resultats = RESULTATS;
    hote.corrige = corrigeDe({ [QUESTION.id]: BONNE_REPONSE });
  }

  it('M3 · revele au presentateur un vote simple : sa seule question, sa bonne option en vert et son histogramme', () => {
    projeterLeCorrige();

    expect(hote.shadowRoot?.querySelectorAll('legend').length).toBe(1);
    expect(noeudsOmbre(hote, 'histogramme').length).toBe(1);
    expect(
      hote.shadowRoot?.querySelector('[data-option="b"]')?.getAttribute('data-correction'),
    ).toBe('juste');
  });

  it('au presentateur, remplace a la revelation les options par leurs barres, la bonne marquee', () => {
    projeterLeCorrige();

    expect(noeudsOmbre(hote, 'option').length).toBe(0);
    expect(
      noeudsOmbre(hote, 'barre')
        .filter((barre) => barre.getAttribute('data-correction') === 'juste')
        .map((barre) => barre.getAttribute('data-option')),
    ).toEqual(['b']);
  });

  it('sur une carte etroite, la piste ne cache pas la marque de la bonne barre', () => {
    hote.style.display = 'block';
    hote.style.width = '300px';
    projeterLeCorrige();

    const barre = hote.shadowRoot?.querySelector<HTMLElement>('[data-correction="juste"]');
    const piste = barre?.querySelector<HTMLElement>('.fp-vote__barre__piste');
    if (!barre || !piste) {
      throw new Error('La bonne barre ou sa piste manque.');
    }
    const cadre = barre.getBoundingClientRect();
    const rail = piste.getBoundingClientRect();

    expect(rail.left - cadre.left).toBeGreaterThanOrEqual(2);
    expect(rail.top - cadre.top).toBeGreaterThanOrEqual(2);
    expect(cadre.right - rail.right).toBeGreaterThanOrEqual(2);
    expect(cadre.bottom - rail.bottom).toBeGreaterThanOrEqual(2);
  });

  it('marque comme fausse l option choisie par l etudiant quand ce n est pas la bonne', () => {
    options(hote)[0].click();

    hote.corrige = corrigeDe({ [QUESTION.id]: BONNE_REPONSE });

    attendreLaSeuleOptionFausse(hote, 'a', 'c');
  });

  it('Q1 · sans option a marquer, l encadre porte seul la bonne reponse', () => {
    expect(marque(hote, 'bonne-reponse')).toBeNull();

    hote.corrige = corrigeDe({ [QUESTION.id]: { cible: BONNE_REPONSE.cible } });

    expect(marque(hote, 'bonne-reponse')?.textContent).toContain('1 480,24 €');
    expect(marque(hote, 'bonne-reponse')?.getAttribute('data-etat')).toBe('confirme');
    expect(hote.shadowRoot?.querySelector('[data-correction]')).toBeNull();
  });

  describe('vote a deux questions', () => {
    beforeEach(() => {
      hote.questionJumelle = JUMELLE;
    });

    function legendes(): (string | undefined)[] {
      return [...(hote.shadowRoot?.querySelectorAll('legend') ?? [])].map((element) =>
        element.textContent?.trim(),
      );
    }

    function optionsJustes(): (string | undefined)[] {
      return options(hote)
        .filter((option) => option.getAttribute('data-correction') === 'juste')
        .map((option) => option.dataset['option']);
    }

    it('fait voter sur la question 1, sans montrer la question 2', () => {
      hote.phase = 'question-1';

      expect(legendes()).toEqual([QUESTION.enonce]);
      expect(hote.shadowRoot?.innerHTML).not.toContain(JUMELLE.enonce);
    });

    it('F-29 · affiche la question que le back sert, sans la deduire de la phase', () => {
      hote.phase = 'question-2';
      hote.questionAffichee = QUESTION.id;

      expect(legende(hote)).toBe(QUESTION.enonce);

      hote.phase = 'question-1';
      hote.questionAffichee = JUMELLE.id;

      expect(legende(hote)).toBe(JUMELLE.enonce);
    });

    it('Q2 · n annonce aucune phase et ne titre aucun histogramme', () => {
      const rendus: string[] = [];
      for (const [phase, affichee] of [
        ['question-1', QUESTION],
        ['question-2', JUMELLE],
      ] as const) {
        hote.phase = phase;
        hote.questionAffichee = affichee.id;
        expect(marque(hote, 'phase')).withContext(phase).toBeNull();
        rendus.push(hote.shadowRoot?.innerHTML ?? '');
      }
      projeterLesDeuxVotesReveles();
      rendus.push(hote.shadowRoot?.innerHTML ?? '');

      for (const phrase of [
        'Votez seul',
        'sans en parler',
        'Première question',
        'Deuxième question',
        'Discutez avec votre voisin',
        'Réponse révélée',
      ]) {
        expect(rendus.join('')).not.toContain(phrase);
      }
      expect(
        hote.shadowRoot?.querySelectorAll('.fp-vote__histogramme > .fp-vote__titre').length,
      ).toBe(0);
    });

    for (const phase of PHASES_DE_VOTE) {
      it(`marque la phase ${phase} sur la carte du vote, que le banc lit`, () => {
        hote.phase = phase;

        expect(hote.shadowRoot?.querySelector('.fp-carte')?.getAttribute('data-phase')).toBe(phase);
      });
    }

    it('ouvre la question 2, meme apres un vote sur la question 1', () => {
      hote.phase = 'question-1';
      options(hote)[0].click();
      const emis: string[] = [];
      hote.addEventListener('fp-vote-submit', (event) =>
        emis.push((event as CustomEvent).detail.questionId),
      );

      hote.phase = 'question-2';
      hote.questionAffichee = JUMELLE.id;

      expect(legende(hote)).toBe(JUMELLE.enonce);
      expect(options(hote).every((bouton) => !bouton.disabled)).toBeTrue();
      options(hote)[1].click();
      expect(emis).toEqual([JUMELLE.id]);
    });

    it('n emet rien quand l hote change la phase', () => {
      const emis: string[] = [];
      hote.addEventListener('fp-vote-phase', () => emis.push('phase'));
      hote.phase = 'question-1';
      hote.phase = 'question-2';
      expect(emis).toEqual([]);
    });

    it('QA-12 · ne montre aucun verdict tant que le serveur le retient, puis ceux qu il sert a la revelation', () => {
      hote.phase = 'question-1';
      options(hote)[0].click();

      expect(marque(hote, 'verdict')).toBeNull();
      expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();

      hote.corrige = CORRIGE_DU_VOTE;
      hote.verdicts = [
        buildVerdictDeReponse({ questionId: QUESTION.id }),
        buildVerdictDeReponse({ questionId: JUMELLE.id, correcte: true, libelleConfusion: null }),
      ];

      expect(
        noeudsOmbre(hote, 'verdict').map((verdict) => verdict.getAttribute('data-etat')),
      ).toEqual(['a-revoir', 'confirme']);
    });

    for (const phase of [null, ...PHASES_DE_VOTE]) {
      it(`QA-12 · montre en phase ${phase} le verdict que le serveur a servi : le retenir revient au serveur seul`, () => {
        hote.phase = phase;
        const question = phase === 'question-2' ? JUMELLE : QUESTION;
        hote.questionAffichee = question.id;
        hote.verdicts = [buildVerdictDeReponse({ questionId: question.id })];

        expect(marque(hote, 'verdict')?.getAttribute('data-etat')).toBe('a-revoir');
      });
    }

    it('QA-01 · au presentateur, un vote clos avant la question 2 projette le seul histogramme de la question 1', () => {
      presenter();
      hote.resultats = RESULTATS;
      hote.phase = 'question-1';
      hote.cloture = true;

      const histogrammes = noeudsOmbre(hote, 'histogramme');
      expect(histogrammes.length).toBe(1);
      expect(histogrammes[0].textContent).toContain('58\u00a0%');
    });

    it('au presentateur, ne montre les histogrammes qu a la revelation', () => {
      presenter();
      hote.resultatsJumelle = RESULTATS_JUMELLE;
      hote.phase = 'question-2';
      hote.questionAffichee = JUMELLE.id;

      expect(marque(hote, 'histogramme')).toBeNull();
      expect(marque(hote, 'decompte')?.textContent).toContain('10');

      hote.corrige = CORRIGE_DU_VOTE;

      expect(noeudsOmbre(hote, 'histogramme').length).toBe(2);
    });

    for (const role of ['etudiant', 'presentateur'] as const) {
      for (const [phase, affichee] of [
        ['question-1', QUESTION],
        ['question-2', JUMELLE],
      ] as const) {
        it(`M3 · revele en ${phase}, affiche au role ${role} les deux questions, chacune avec sa bonne option en vert`, () => {
          hote.setAttribute('data-cours-role', role);
          hote.phase = phase;
          hote.questionAffichee = affichee.id;

          hote.corrige = CORRIGE_DU_VOTE;

          expect(legendes()).toEqual([QUESTION.enonce, JUMELLE.enonce]);
          expect(optionsJustes()).toEqual(['b', 'j-b']);
          expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();
          expect(marque(hote, 'bonne-reponse')).toBeNull();
          expect(marque(hote, 'revelation')).toBeNull();
        });
      }
    }

    it('M3 · au presentateur, projette a la revelation l histogramme de chaque question, vide sans reponse', () => {
      presenter();
      hote.resultats = RESULTATS;

      hote.corrige = CORRIGE_DU_VOTE;

      const histogrammes = noeudsOmbre(hote, 'histogramme');
      expect(histogrammes.length).toBe(2);
      expect(histogrammes[0].textContent).toContain('58 %');
      expect(histogrammes[1].querySelectorAll('[data-testid="barre"]').length).toBe(0);
    });

    function revelerLaJumelle(): void {
      hote.resultatsJumelle = RESULTATS_JUMELLE;
      hote.phase = 'question-2';
      hote.questionAffichee = JUMELLE.id;
      hote.corrige = CORRIGE_DU_VOTE;
    }

    function projeterLesDeuxVotesReveles(): void {
      presenter();
      hote.resultats = RESULTATS;
      revelerLaJumelle();
    }

    it('RET-20 · projette les deux votes une fois la reponse revelee', () => {
      projeterLesDeuxVotesReveles();

      const histogrammes = noeudsOmbre(hote, 'histogramme');
      expect(histogrammes[0].textContent).toContain('58\u00a0%');
      expect(histogrammes[1].textContent).toContain('80\u00a0%');
    });

    it('QF-14 · cote a cote, chaque barre garde son libelle, sa piste et son pourcentage alignes', () => {
      hote.style.cssText = 'display:block;width:900px;';
      projeterLesDeuxVotesReveles();

      const desalignees = [...(hote.shadowRoot?.querySelectorAll('[data-testid="barre"]') ?? [])]
        .map((barre) => [...barre.children].map((cellule) => cellule.getBoundingClientRect()))
        .filter(
          ([libelle, piste, pourcentage]) =>
            !(libelle.right <= piste.left && piste.right <= pourcentage.left) ||
            piste.top >= libelle.bottom ||
            piste.bottom <= libelle.top,
        );

      expect(noeudsOmbre(hote, 'barre').length).toBe(
        QUESTION.options.length + JUMELLE.options.length + 2,
      );
      expect(desalignees.length).toBe(0);
    });

    it('QF-16 · dans une carte etroite, chaque barre passe sous son libelle quelle que soit la largeur de la toile', () => {
      presenter();
      hote.style.cssText = 'display:block;width:280px;';
      revelerLaJumelle();

      const barres = [...(hote.shadowRoot?.querySelectorAll('[data-testid="barre"]') ?? [])].map(
        (barre) => [...barre.children].map((cellule) => cellule.getBoundingClientRect()),
      );

      expect(barres.length).toBeGreaterThan(0);
      for (const [libelle, piste] of barres) {
        expect(piste.top).toBeGreaterThanOrEqual(libelle.bottom - 1);
        expect(piste.width).toBeGreaterThan(200);
      }
    });

    it('Q1 · ne marque aucune option quand l option revelee n est pas un texte', () => {
      presenter();

      hote.corrige = corrigeDe({ [QUESTION.id]: { cible: BONNE_REPONSE.cible, optionId: 7 } });

      expect(options(hote).filter((option) => option.hasAttribute('data-correction'))).toEqual([]);
      expect(marque(hote, 'bonne-reponse')?.textContent).toContain(BONNE_REPONSE.cible);
    });
  });

  it('montre le verdict d un vote simple des qu il arrive', () => {
    hote.verdicts = [buildVerdictDeReponse({ questionId: QUESTION.id })];

    expect(marque(hote, 'verdict')?.textContent).toContain('À revoir');
    expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();
  });

  it('montre le deja repondu et ferme le vote', () => {
    hote.dejaRepondu = true;

    expect(marque(hote, 'deja-repondu')).not.toBeNull();
    expect(options(hote).every((bouton) => bouton.disabled)).toBeTrue();
  });

  it('ignore une cle html ou un nom d etudiant inconnu dans resultats.parOption', () => {
    presenter();
    hote.cloture = true;
    const cleMalicieuse = '<img src=x onerror="alert(1)">';
    hote.resultats = {
      total: 14,
      parOption: { a: 7, b: 4, c: 1, [cleMalicieuse]: 1, 'Jean Dupont': 1 },
    };

    expect(hote.shadowRoot?.querySelector('img')).toBeNull();
    expect(hote.shadowRoot?.innerHTML).not.toContain('Jean Dupont');
    expect(hote.shadowRoot?.querySelectorAll('[data-testid="barre"]').length).toBe(4);
  });

  it('donne a chaque barre une largeur qui reflete sa proportion', () => {
    presenter();
    hote.cloture = true;
    hote.resultats = RESULTATS;
    const largeurs = new Map(
      [...(hote.shadowRoot?.querySelectorAll<HTMLElement>('[data-testid="barre"]') ?? [])].map(
        (barre) => [
          barre.getAttribute('data-option') ?? '',
          barre.querySelector<HTMLElement>('[data-testid="barre-valeur"]')?.style.width,
        ],
      ),
    );
    expect(Number.parseFloat(largeurs.get('a') ?? '')).toBeCloseTo(58.33, 1);
    expect(Number.parseFloat(largeurs.get('b') ?? '')).toBeCloseTo(33.33, 1);
    expect(Number.parseFloat(largeurs.get('c') ?? '')).toBeCloseTo(8.33, 1);
  });

  it('etiquette chaque barre avec le libelle de son option', () => {
    presenter();
    hote.cloture = true;
    hote.resultats = { total: 12, parOption: { a: 7, b: 4, [ID_JE_NE_SAIS_PAS]: 1 } };
    const libelles = [
      ...(hote.shadowRoot?.querySelectorAll('[data-testid="barre-libelle"]') ?? []),
    ].map((etiquette) => etiquette.textContent);
    expect(libelles).toEqual(['1 400 €', '1 480,24 €', '1 040 €', 'Je ne sais pas']);
  });

  it('pose toutes les pistes sur un rail de meme longueur quels que soient les libelles', () => {
    hote.style.display = 'block';
    hote.style.width = '600px';
    presenter();
    hote.cloture = true;
    hote.question = buildVoteQuestion({
      id: 'Q-RAIL-01',
      options: [
        { id: 'a', libelle: 'Non' },
        { id: 'b', libelle: 'Un libelle nettement plus long que le premier' },
      ],
    });
    hote.resultats = { total: 100, parOption: { a: 95, b: 5 } };
    const largeurs = [
      ...(hote.shadowRoot?.querySelectorAll<HTMLElement>('.fp-vote__barre__piste') ?? []),
    ].map((piste) => piste.getBoundingClientRect().width);
    expect(largeurs.length).toBe(3);
    expect(largeurs[0]).toBeGreaterThan(0);
    expect(largeurs[1]).toBeCloseTo(largeurs[0], 1);
  });

  it('toute classe fp emise par la brique porte une regle dans la feuille', () => {
    hote.setAttribute('data-cours-role', 'presentateur');
    hote.questionJumelle = JUMELLE;
    hote.phase = 'question-2';
    hote.corrige = CORRIGE_DU_VOTE;
    hote.resultats = RESULTATS;
    hote.resultatsJumelle = RESULTATS_JUMELLE;
    hote.verdicts = [buildVerdictDeReponse({ questionId: JUMELLE.id })];
    expect(classesOrphelines(hote, 'vote')).toEqual([]);
  });
});
