import {
  atelierCorrige,
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../testing/formations/etapes-montees';
import {
  choisirDans,
  hypothesesDe,
  type Issue,
  reponseDe,
} from '../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';
import { TITRES } from '../contenus/titres';
import { hypotheseARefaire } from '../hypotheses/issue-d-une-hypothese';

const FORMATION = 'prompt-grand-public';
const BILAN = 10;
const A_CAS_REEL = 'automatiser-avec-ia';
const BILAN_A_CAS_REEL = 6;
const HYPOTHESES = hypothesesDe(FORMATION);

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const zoneDuRefaire = (montees: EtapesMontees): HTMLElement | null =>
  montees.etape().querySelector<HTMLElement>('.refaire');

async function poser(montees: EtapesMontees, numero: number, issue: Issue): Promise<void> {
  await montees.aller(`/#etape-${numero + 1}`);
  choisirDans(
    montees.etape().querySelector<HTMLElement>('.hypothese'),
    reponseDe(HYPOTHESES[numero - 1], issue),
  );
  await montees.presser('Je valide');
}

async function refaire(montees: EtapesMontees, numero: number, issue: Issue): Promise<void> {
  choisirDans(zoneDuRefaire(montees), reponseDe(hypotheseARefaire(HYPOTHESES[numero - 1]), issue));
  await montees.presser('Je valide');
}

const etatsDe = (montees: EtapesMontees): readonly string[] =>
  textes(montees.etape(), '.points li strong');

const pointDe = (montees: EtapesMontees, numero: number): HTMLElement =>
  montees
    .etape()
    .querySelectorAll<HTMLElement>('.points li')
    .item(numero - 1) ?? document.createElement('li');

async function suivreLePoint(montees: EtapesMontees, numero: number): Promise<void> {
  pointDe(montees, numero).querySelector('a')?.click();
  await montees.reposer();
}

async function bilanApres(...issues: readonly Issue[]): Promise<EtapesMontees> {
  const [premiere, ...essais] = issues;
  const montees = await etapesMontees(FORMATION);
  await poser(montees, 1, premiere);
  for (const [rang, essai] of essais.entries()) {
    if (rang > 0) await montees.presser('Réessayer');
    await refaire(montees, 1, essai);
  }
  await montees.aller(`/#etape-${BILAN}`);
  return montees;
}

const suivantesDe = (montees: EtapesMontees): readonly (readonly [string, string | null])[] =>
  [...montees.etape().querySelectorAll<HTMLAnchorElement>('.suivante a')].map((lien) => [
    texteDe(lien),
    lien.getAttribute('href'),
  ]);

describe('BIL-1 · acquis, à revoir, pas encore fait', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  for (const [cas, issues, attendu] of [
    ['démentie, puis cas refait juste', ['faux', 'juste'], 'Acquis'],
    ['démentie, cas non refait', ['faux'], 'À revoir'],
    ['confirmée, cas refait faux', ['juste', 'faux'], 'À revoir'],
    ['confirmée, cas refait faux deux fois', ['juste', 'faux', 'faux'], 'À revoir'],
    ['refaire faux, puis réessai juste', ['faux', 'faux', 'juste'], 'Acquis'],
    ['confirmée, cas non refait', ['juste'], 'Acquis'],
  ] as readonly (readonly [string, readonly Issue[], string])[]) {
    it(`hypothèse ${cas} → « ${attendu} »`, async () => {
      const montees = await bilanApres(...issues);

      expect(etatsDe(montees)).toEqual([
        attendu,
        ...HYPOTHESES.slice(1).map(() => 'Pas encore fait'),
      ]);
      expect(texteDe(pointDe(montees, 1))).toContain(enLigne(HYPOTHESES[0].nom));
      expect(texteDe(pointDe(montees, 1)).includes(enLigne(HYPOTHESES[0].lecon))).toBe(
        attendu === 'À revoir',
      );
      expect(textes(pointDe(montees, 1), 'a').includes('Revoir')).toBe(attendu === 'À revoir');
    });
  }

  it('point pas encore fait → son nom et un lien vers son étape, jamais sa leçon', async () => {
    const montees = await bilanApres('juste');

    expect(texteDe(pointDe(montees, 3))).toContain(enLigne(HYPOTHESES[2].nom));
    expect(texteDe(pointDe(montees, 3))).not.toContain(enLigne(HYPOTHESES[2].lecon));

    await suivreLePoint(montees, 3);

    expect(montees.affichees()).toEqual([4]);
  });

  it('deux essais faux, « Revoir », « Refaire ce cas », juste → « Acquis »', async () => {
    const montees = await bilanApres('faux', 'faux', 'faux');
    await suivreLePoint(montees, 1);

    expect(montees.affichees()).toEqual([2]);

    await montees.presser('Refaire ce cas');

    expect(texteDe(zoneDuRefaire(montees)?.querySelector('.refaire__verdict'))).toBe('');
    expect(montees.etape().querySelectorAll('.refaire input:checked').length).toBe(0);

    await refaire(montees, 1, 'juste');
    await montees.aller(`/#etape-${BILAN}`);

    expect(etatsDe(montees)[0]).toBe('Acquis');
  });

  it('« Refaire ce cas » → deux essais neufs : « Pas encore », « Réessayer », puis la bonne réponse', async () => {
    const montees = await bilanApres('faux', 'faux', 'faux');
    await suivreLePoint(montees, 1);
    await montees.presser('Refaire ce cas');
    await refaire(montees, 1, 'faux');

    expect(texteDe(zoneDuRefaire(montees))).toContain('Pas encore');

    await montees.presser('Réessayer');
    await refaire(montees, 1, 'faux');

    expect(texteDe(zoneDuRefaire(montees))).toContain('La bonne réponse');
  });

  it('page rouverte après deux essais faux → « Revoir » mène encore à « Refaire ce cas »', async () => {
    await bilanApres('faux', 'faux', 'faux');
    const rouvertes = await etapesRouvertes(FORMATION, `/#etape-${BILAN}`);

    expect(etatsDe(rouvertes)[0]).toBe('À revoir');

    await suivreLePoint(rouvertes, 1);
    await rouvertes.presser('Refaire ce cas');
    await refaire(rouvertes, 1, 'juste');
    await rouvertes.aller(`/#etape-${BILAN}`);

    expect(etatsDe(rouvertes)[0]).toBe('Acquis');
  });

  it('aucune réponse → tout « Pas encore fait », jamais « 0 % » ni une note', async () => {
    const montees = await etapesMontees(FORMATION, `/#etape-${BILAN}`);
    const points = texteDe(montees.etape().querySelector('app-bilan'));

    expect(etatsDe(montees)).toEqual(HYPOTHESES.map(() => 'Pas encore fait'));
    expect(points).not.toMatch(/\d\s*%|\/\s*\d/);
    expect(montees.etape().querySelector('.criteres')).toBeNull();
    expect(points).not.toContain('Vos ateliers');
  });

  it('atelier corrigé → chaque critère et son état ; « à vérifier » ni réussi ni à revoir', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    await montees.aller(`/#etape-${BILAN_A_CAS_REEL}`);

    expect(textes(montees.etape(), '.criteres li')).toEqual([
      'Réussi Vous dites quelle preuve un message doit porter pour entrer',
      'À revoir Vous dites ce qui est écarté d’office',
      'À vérifier vous-même Vous dites quoi faire en cas de doute',
    ]);
    expect(texteDe(montees.etape())).not.toContain('Pas encore fait');
  });

  it('refaire corrigé aussi → les deux ateliers, chacun sous son nom', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    await montees.aller('/#etape-5');
    await montees.corriger();
    await montees.aller(`/#etape-${BILAN_A_CAS_REEL}`);

    expect(textes(montees.etape(), '.criteres h4')).toEqual(['Atelier', 'À refaire']);
    expect(montees.etape().querySelectorAll('.criteres li').length).toBe(6);
  });

  it('pratique changée → nommée après les points, puis la méthode, les limites, les sources, la suite', async () => {
    const montees = await etapesMontees(FORMATION);
    await poser(montees, 1, 'faux');
    await montees.presser('Je change ma façon de faire');
    await montees.aller(`/#etape-${BILAN}`);
    const texte = texteDe(montees.etape());
    const ordre = [
      'À revoir',
      `Vous changez 1 pratique\u00a0: ${enLigne(HYPOTHESES[0].nom)}`,
      'La méthode à copier',
      'Ce que cette méthode ne fait pas',
      'Sources',
      'Et après',
    ].map((repere) => texte.indexOf(repere));

    expect(ordre).not.toContain(-1);
    expect(ordre).toEqual([...ordre].sort((a, b) => a - b));
  });

  for (const [slug, etape, suivante] of [
    ['prompt-grand-public', 10, 'automatiser-avec-ia'],
    ['prompt-decideurs', 10, 'audit-seo-diy'],
    ['audit-seo-diy', 6, 'ia-contredit-ia-decideurs'],
    ['prompt-developpeurs', 9, 'prouver-son-code-avec-une-ia'],
    ['prouver-son-code-avec-une-ia', 6, 'ia-contredit-ia-developpeurs'],
  ] as readonly (readonly [SlugDeFormation, number, SlugDeFormation])[]) {
    it(`${slug} → formation suivante : ${suivante}`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${etape}`);

      expect(suivantesDe(montees)).toEqual([
        [enLigne(TITRES[suivante]), `/formations/${suivante}`],
      ]);
    });
  }

  for (const [slug, etape, publics] of [
    ['automatiser-avec-ia', 6, ['Décideurs', 'Développeurs']],
    ['ia-contredit-ia-decideurs', 9, ['Grand public', 'Développeurs']],
    ['ia-contredit-ia-developpeurs', 9, ['Grand public', 'Décideurs']],
  ] as readonly (readonly [SlugDeFormation, number, readonly string[]])[]) {
    it(`${slug}, dernière de son public → les autres publics : ${publics.join(', ')}`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${etape}`);

      expect(suivantesDe(montees).map(([libelle]) => libelle)).toEqual(publics);
      for (const [, adresse] of suivantesDe(montees)) {
        expect(adresse).toMatch(/^\/formations\/digitale\?public=/);
      }
    });
  }

  it('formation à cas réel → aucune liste d’hypothèses', async () => {
    const montees = await etapesMontees(A_CAS_REEL, `/#etape-${BILAN_A_CAS_REEL}`);

    expect(montees.etape().querySelector('app-bilan')).not.toBeNull();
    expect(montees.etape().querySelector('.points')).toBeNull();
    expect(texteDe(montees.etape())).not.toContain('Vos hypothèses');
  });
});
