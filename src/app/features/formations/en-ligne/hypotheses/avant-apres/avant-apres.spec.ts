import {
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../../testing/formations/etapes-montees';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';
import { hypothesesDe } from '../../../../../../testing/formations/hypotheses-montees';
import {
  poserDansLaPage,
  refaireDansLaPage,
} from '../../../../../../testing/formations/repondre-dans-la-page';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';
import { hypotheseARefaire } from '../issue-d-une-hypothese';
import type { Hypothese } from '../hypothese.model';

const FORMATION = 'prompt-grand-public';
const EXPERT = hypothesesDe(FORMATION)[0];

const compact = (texte: string): string => texte.replace(/\s+/g, ' ').trim();

const mots = (texte: string): string =>
  compact(texte.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' '));

const blocs = (montees: EtapesMontees): readonly HTMLElement[] => [
  ...montees.page.querySelectorAll<HTMLElement>('.hypothese__demande'),
];

interface Version {
  readonly texte: string;
  readonly garde: string;
  readonly retraits: readonly string[];
  readonly ajouts: readonly string[];
}

function version(bloc: HTMLElement | undefined, titre: 'Avant' | 'Après'): Version {
  const section = [...(bloc?.querySelectorAll('section') ?? [])].find(
    (candidate) => texteDe(candidate.querySelector('h3')) === titre,
  );
  const phrase = section?.querySelector('p') ?? document.createElement('p');
  const garde = phrase.cloneNode(true) as HTMLElement;
  garde.querySelectorAll('del, ins').forEach((marque) => marque.remove());
  return {
    texte: compact(texteDe(phrase)),
    garde: compact(texteDe(garde)),
    retraits: textes(phrase, 'del').map(compact),
    ajouts: textes(phrase, 'ins').map(compact),
  };
}

const bonnesOptions = (hypothese: Hypothese): readonly string[] => {
  const refaire = hypotheseARefaire(hypothese);
  return refaire.forme === 'curseur'
    ? []
    : refaire.questions.flatMap(({ options, juste }) => [
        options[juste].nom,
        ...(options[juste].texte === undefined ? [] : [options[juste].texte]),
      ]);
};

async function etapePosee(): Promise<EtapesMontees> {
  const montees = await etapesMontees(FORMATION, '/#etape-2');
  await poserDansLaPage(montees, EXPERT, 'faux');
  return montees;
}

describe('AVA-1 · la demande, avant et après', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('« Jouer l’expert » → le rôle retiré, l’exigence ajoutée', async () => {
    const [bloc] = blocs(await etapePosee());

    expect(textes(bloc ?? document.createElement('div'), 'h3')).toEqual(['Avant', 'Après']);
    expect(version(bloc, 'Avant')).toEqual({
      texte: 'Tu es un grand physicien. Pourquoi le ciel est-il bleu ?',
      garde: 'Pourquoi le ciel est-il bleu ?',
      retraits: ['Tu es un grand physicien.'],
      ajouts: [],
    });
    expect(version(bloc, 'Après')).toEqual({
      texte: 'Pourquoi le ciel est-il bleu ? Réponds en trois phrases, pour un enfant de dix ans.',
      garde: 'Pourquoi le ciel est-il bleu ?',
      retraits: [],
      ajouts: ['Réponds en trois phrases, pour un enfant de dix ans.'],
    });
  });

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → chaque réponse validée montre une seule demande, avant et après`, async () => {
      const montees = await etapesMontees(slug);
      const hypotheses = hypothesesDe(slug);
      expect(hypotheses.length).toBeGreaterThan(2);

      for (const [rang, hypothese] of hypotheses.entries()) {
        await montees.aller(`/#etape-${rang + 2}`);
        expect(montees.etape().querySelector('.hypothese__demande'))
          .withContext(`${hypothese.pratique}, avant validation`)
          .toBeNull();

        await poserDansLaPage(montees, hypothese, 'faux');
        const deLEtape = montees.etape().querySelectorAll<HTMLElement>('.hypothese__demande');
        const avant = version(deLEtape[0], 'Avant');
        const apres = version(deLEtape[0], 'Après');

        expect(deLEtape.length).withContext(hypothese.pratique).toBe(1);
        expect(avant.garde).withContext(hypothese.pratique).not.toBe('');
        expect(avant.garde).withContext(hypothese.pratique).toBe(apres.garde);
        expect(avant.ajouts).withContext(hypothese.pratique).toEqual([]);
        expect(apres.retraits).withContext(hypothese.pratique).toEqual([]);
        expect(avant.retraits.length + apres.ajouts.length)
          .withContext(hypothese.pratique)
          .toBeGreaterThan(0);
        for (const option of bonnesOptions(hypothese)) {
          expect(mots(apres.texte)).withContext(hypothese.pratique).not.toContain(mots(option));
        }
      }
    });
  }

  for (const [slug, pratique] of [
    ['ia-contredit-ia-decideurs', 'ordre-des-offres'],
    ['ia-contredit-ia-developpeurs', 'ordre'],
  ] as const) {
    it(`${slug}, « ${pratique} » → l’après garde le premier ordre et ajoute le second`, async () => {
      const rang = hypothesesDe(slug).findIndex((hypothese) => hypothese.pratique === pratique);
      const montees = await etapesMontees(slug, `/#etape-${rang + 2}`);
      await poserDansLaPage(montees, hypothesesDe(slug)[rang], 'faux');
      const [bloc] = blocs(montees);

      expect(version(bloc, 'Avant').retraits).toEqual([]);
      expect(version(bloc, 'Après').texte).toContain(version(bloc, 'Avant').texte);
      expect(version(bloc, 'Après').ajouts.length).toBe(1);
    });
  }

  it('cas refait validé → jamais un second bloc, jamais dans « À refaire »', async () => {
    const montees = await etapePosee();
    await refaireDansLaPage(montees, EXPERT, 'juste');

    expect(blocs(montees).length).toBe(1);
    expect(montees.etape().querySelector('.refaire .hypothese__demande')).toBeNull();
  });

  it('réponse gardée, page rouverte → le bloc revient avec le résultat', async () => {
    await etapePosee();
    const rouvertes = await etapesRouvertes(FORMATION, '/#etape-2');

    expect(rouvertes.etape().querySelector('.hypothese__resultat')).not.toBeNull();
    expect(blocs(rouvertes).length).toBe(1);
  });

  it('sans la couleur → le retrait est barré, l’ajout souligné', async () => {
    const [bloc] = blocs(await etapePosee());
    const trait = (balise: 'del' | 'ins'): string => {
      const marque = bloc?.querySelector(balise);
      return marque ? getComputedStyle(marque).textDecorationLine : '';
    };

    expect(trait('del')).toBe('line-through');
    expect(trait('ins')).toBe('underline');
  });

  it('page servie sans script → les hypothèses sans aucun bloc', async () => {
    const montees = await etapesMontees(FORMATION, '/', 'server');

    expect(montees.page.querySelectorAll('.hypothese').length).toBe(6);
    expect(blocs(montees).length).toBe(0);
  });
});
