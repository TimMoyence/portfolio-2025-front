import type { CorrectionServie, VerdictDeReponse } from '../../retours';
import { FpNumeric } from '../FpNumeric';
import { FpRecall } from '../FpRecall';
import { FpVote } from '../FpVote';
import { metadonnees } from '../../../../../testing/factories/formations/cours.factory';

const INDICE = 'Vous avez l’écart en valeur. À quoi le comparer ?';
const CALCUL = '(240 − 200) / 200 = 0,20, soit 20 %.';
const LECON = 'Leçon : le taux d’évolution';
const OPTIONS = [
  { id: 'a', libelle: '20 %' },
  { id: 'b', libelle: '40 %' },
];

const METADONNEES = metadonnees({});

const RIEN: CorrectionServie = {
  indice: null,
  secondEssaiOuvert: false,
  secondEssaiJuste: null,
  calcul: null,
  bonneReponse: null,
  lecon: null,
  leconServie: false,
};
const OUVERT: CorrectionServie = { ...RIEN, indice: INDICE, secondEssaiOuvert: true };
const CORRIGE: CorrectionServie = {
  ...RIEN,
  calcul: CALCUL,
  bonneReponse: '20 %',
  lecon: LECON,
  leconServie: true,
};

const verdict = (correcte: boolean, correction: CorrectionServie): VerdictDeReponse => ({
  questionId: 'q1',
  correcte,
  libelleConfusion: correcte ? null : INDICE,
  correction,
});

interface Banc {
  readonly brique: HTMLElement;
  readonly repondre: (juste: boolean) => void;
  readonly recevoir: (recu: VerdictDeReponse) => void;
  readonly envois: Record<string, unknown>[];
}

function monter<B extends FpVote | FpNumeric | FpRecall>(
  nom: string,
  classe: new () => B,
  evenement: string,
  preparer: (brique: B) => void,
  repondre: (brique: B, juste: boolean) => void,
  recevoir: (brique: B, recu: VerdictDeReponse) => void,
): Banc {
  const balise = `${nom}-second-essai`;
  if (customElements.get(balise) === undefined) {
    customElements.define(balise, class extends (classe as unknown as typeof FpVote) {});
  }
  const brique = document.createElement(balise) as unknown as B;
  const envois: Record<string, unknown>[] = [];
  brique.addEventListener(evenement, (recu) =>
    envois.push((recu as CustomEvent<Record<string, unknown>>).detail),
  );
  preparer(brique);
  document.body.append(brique);
  return {
    brique,
    envois,
    repondre: (juste) => repondre(brique, juste),
    recevoir: (recu) => recevoir(brique, recu),
  };
}

function trouver(brique: HTMLElement, marque: string): HTMLElement | null {
  return brique.shadowRoot?.querySelector<HTMLElement>(`[data-testid="${marque}"]`) ?? null;
}

function choisir(brique: HTMLElement, juste: boolean): void {
  brique.shadowRoot
    ?.querySelector<HTMLButtonElement>(`[data-option="${juste ? 'a' : 'b'}"]`)
    ?.click();
}

const BRIQUES: readonly (readonly [string, () => Banc])[] = [
  [
    'un vote',
    () =>
      monter(
        'fp-vote',
        FpVote,
        'fp-vote-submit',
        (brique) => {
          brique.question = { id: 'q1', enonce: 'Quel taux ?', options: OPTIONS };
        },
        choisir,
        (brique, recu) => {
          brique.verdicts = [recu];
        },
      ),
  ],
  [
    'un nombre',
    () =>
      monter(
        'fp-numeric',
        FpNumeric,
        'fp-numeric-submit',
        (brique) => {
          brique.question = {
            id: 'q1',
            enonce: 'Quel taux ?',
            unite: '%',
            metadonnees: METADONNEES,
          };
        },
        (brique, juste) => {
          const champ = trouver(brique, 'champ') as HTMLInputElement;
          champ.value = juste ? '20' : '40';
          champ.dispatchEvent(new Event('input'));
          trouver(brique, 'valider')?.click();
        },
        (brique, recu) => {
          brique.verdict = recu;
        },
      ),
  ],
  [
    'un rappel',
    () =>
      monter(
        'fp-recall',
        FpRecall,
        'fp-recall-submit',
        (brique) => {
          brique.question = {
            id: 'q1',
            enonce: 'Quel taux ?',
            options: OPTIONS,
            metadonnees: METADONNEES,
          };
          brique.delaiMs = 0;
        },
        choisir,
        (brique, recu) => {
          brique.verdict = recu;
        },
      ),
  ],
];

for (const [nature, creer] of BRIQUES) {
  describe(`LEC-2 · l'erreur se comprend, pour ${nature}`, () => {
    let banc: Banc;

    const vue = () => ({
      verdict: trouver(banc.brique, 'verdict')?.querySelector('strong')?.textContent ?? null,
      etat: trouver(banc.brique, 'verdict')?.dataset['etat'] ?? null,
      indice: trouver(banc.brique, 'confusion')?.textContent ?? null,
      reessayer: trouver(banc.brique, 'reessayer')?.textContent ?? null,
      calcul: trouver(banc.brique, 'calcul')?.textContent ?? null,
      lecon: trouver(banc.brique, 'lecon')?.textContent ?? null,
    });
    const SANS_VERDICT = {
      verdict: null,
      etat: null,
      indice: null,
      reessayer: null,
      calcul: null,
      lecon: null,
    };
    const A_REPRENDRE = {
      ...SANS_VERDICT,
      verdict: 'À revoir',
      etat: 'a-revoir',
      indice: INDICE,
      reessayer: 'Réessayer',
    };

    beforeEach(() => {
      banc = creer();
    });

    afterEach(() => banc.brique.remove());

    it('laisse une réponse choisie neutre tant que le verdict n’est pas servi', () => {
      banc.repondre(false);

      expect(vue()).toEqual(SANS_VERDICT);
      expect(banc.brique.shadowRoot?.querySelector('[data-correction]')).toBeNull();
    });

    it('montre l’indice et « Réessayer », sans donner la bonne réponse', () => {
      banc.repondre(false);
      banc.recevoir(verdict(false, OUVERT));

      expect(vue()).toEqual(A_REPRENDRE);
      expect(trouver(banc.brique, 'bonne-reponse')).toBeNull();
    });

    it('rouvre la saisie puis envoie un second essai, une seule fois', () => {
      banc.repondre(false);
      banc.recevoir(verdict(false, OUVERT));
      banc.repondre(true);

      expect(banc.envois.length).toBe(1);

      trouver(banc.brique, 'reessayer')?.click();
      banc.repondre(true);
      banc.repondre(false);

      expect(banc.envois.map(({ secondEssai }) => secondEssai ?? false)).toEqual([false, true]);
      expect(vue().reessayer).toBeNull();
    });

    it('dit « Juste au second essai », avec le calcul et la leçon', () => {
      banc.recevoir(verdict(false, { ...CORRIGE, secondEssaiJuste: true }));

      expect(vue()).toEqual({
        ...SANS_VERDICT,
        verdict: 'Juste au second essai',
        etat: 'confirme',
        calcul: CALCUL,
        lecon: LECON,
      });
    });

    it('après un second essai faux, explique et ne propose plus de réessayer', () => {
      banc.recevoir(verdict(false, { ...CORRIGE, secondEssaiJuste: false }));

      expect(vue()).toEqual({
        ...A_REPRENDRE,
        reessayer: null,
        calcul: CALCUL,
        lecon: LECON,
      });
    });

    it('dit « Juste » en vert dès la première réponse juste', () => {
      banc.recevoir(verdict(true, { ...RIEN, calcul: CALCUL }));

      expect(vue()).toEqual({
        ...SANS_VERDICT,
        verdict: 'Juste',
        etat: 'confirme',
        calcul: CALCUL,
      });
    });

    it('n’ouvre une leçon que si son écran est déjà servi', () => {
      const demandes: unknown[] = [];
      banc.brique.addEventListener('fp-lecon-ouvrir', (recu) =>
        demandes.push((recu as CustomEvent).detail),
      );
      banc.recevoir(verdict(false, { ...CORRIGE, leconServie: false }));

      expect(trouver(banc.brique, 'lecon')?.localName).toBe('p');

      banc.recevoir(verdict(false, CORRIGE));
      trouver(banc.brique, 'lecon')?.click();

      expect(trouver(banc.brique, 'lecon')?.localName).toBe('button');
      expect(demandes).toEqual([{ titre: LECON }]);
    });
  });
}
