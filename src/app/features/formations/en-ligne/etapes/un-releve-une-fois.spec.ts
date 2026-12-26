import {
  etapesMontees,
  type EtapesMontees,
} from '../../../../../testing/formations/etapes-montees';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import { poserDansLaPage } from '../../../../../testing/formations/repondre-dans-la-page';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../contenus/contenus';

const FORMATION = 'prompt-grand-public';
const HYPOTHESES = hypothesesDe(FORMATION);
const LIMITES = 'Voir les limites';
const ETUDES = 'Voir les études citées\u00a0: leurs titres donnent des réponses';
const SOURCES = 'Voir les sources';

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const auBilan = async (slug: SlugDeFormation): Promise<EtapesMontees> => {
  const montees = await etapesMontees(slug);
  await montees.aller(`/#etape-${montees.etapes().length}`);
  return montees;
};

const repli = (zone: HTMLElement, resume: string): HTMLDetailsElement | undefined =>
  [...zone.querySelectorAll('details')].find(
    (details) => texteDe(details.querySelector('summary')) === resume,
  );

async function bilanApres(fausses: number, justes: number): Promise<EtapesMontees> {
  const montees = await etapesMontees(FORMATION);
  for (const [rang, hypothese] of HYPOTHESES.slice(0, fausses + justes).entries()) {
    await montees.aller(`/#etape-${rang + 2}`);
    await poserDansLaPage(montees, hypothese, rang < fausses ? 'faux' : 'juste');
  }
  return montees;
}

const ouvrirLeBilan = async (montees: EtapesMontees): Promise<string> => {
  await montees.aller(`/#etape-${montees.etapes().length}`);
  return texteDe(montees.etape());
};

describe('ESS-5 · un relevé, une fois', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('« Comprendre » de prouver-son-code-avec-une-ia → un tableau de sept lignes lu par tous, aucune barre', async () => {
    const montees = await etapesMontees('prouver-son-code-avec-une-ia');
    const tableau = montees.page.querySelector('table');
    const etape = tableau?.closest('[data-etape]');

    expect(tableau?.querySelectorAll('tbody tr').length).toBe(7);
    expect(tableau?.closest('[aria-hidden="true"]')).toBeNull();
    expect(etape?.querySelector('app-schema, .schema, [aria-hidden="true"]')).toBeNull();
  });

  for (const [cas, fausses, justes, compte] of [
    ['toutes posées, trois démenties', 3, 3, '6 hypothèses posées sur 6, 3 démenties.'],
    ['une seule, juste', 0, 1, '1 hypothèse posée sur 6, 0 démentie.'],
    ['aucune réponse', 0, 0, '0 hypothèse posée sur 6'],
  ] as const) {
    it(`${cas} → le bilan s’ouvre sur « ${compte} », une fois`, async () => {
      const montees = await bilanApres(fausses, justes);
      const texte = await ouvrirLeBilan(montees);

      expect(textes(montees.etape(), 'h2, h3, p, li').slice(0, 2)).toEqual(['Bilan', compte]);
      expect(texte.split('sur 6').length).toBe(2);
    });
  }

  it('une pratique changée → le compte, suivi de la pratique, avant la liste', async () => {
    const montees = await bilanApres(1, 0);
    await montees.presser('Je change ma façon de faire');
    const texte = await ouvrirLeBilan(montees);

    expect(texte).toContain(
      `1 démentie. Vous changez 1 pratique\u00a0: ${enLigne(HYPOTHESES[0].nom)}`,
    );
    expect(texte.indexOf('Vous changez')).toBeLessThan(texte.indexOf('Vos hypothèses'));
  });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → limites et sources repliées sous leur titre, entières`, async () => {
      const montees = await auBilan(slug);
      const aEtudes = FORMATIONS_A_HYPOTHESES.includes(slug);
      const limites = repli(montees.etape(), LIMITES);
      const sources = repli(montees.etape(), aEtudes ? ETUDES : SOURCES);

      expect([limites?.open, sources?.open]).toEqual([false, false]);
      expect(textes(montees.etape(), 'h3')).toEqual(
        jasmine.arrayContaining(['Ce que cette méthode ne fait pas', 'Sources']),
      );
      expect(textes(limites ?? document.createElement('div'), 'li')).toEqual(
        CONTENUS[slug].limites.map(enLigne),
      );
      expect(sources?.querySelectorAll('.source').length).toBeGreaterThan(0);
      expect(repli(montees.etape(), aEtudes ? SOURCES : ETUDES)).toBeUndefined();
    });
  }

  it('audit-seo-diy → trois liens, sans langue anglaise annoncée', async () => {
    const sources = repli((await auBilan('audit-seo-diy')).etape(), SOURCES);

    expect(sources?.querySelectorAll('a').length).toBe(3);
    expect(sources?.querySelectorAll('[lang="en"]').length).toBe(0);
  });

  for (const slug of [FORMATION, 'audit-seo-diy'] as const) {
    it(`${slug}, page servie sans script → les deux replis présents`, async () => {
      const { page } = await etapesMontees(slug, '/', 'server');

      expect(repli(page, LIMITES)).toBeDefined();
      expect(repli(page, slug === FORMATION ? ETUDES : SOURCES)).toBeDefined();
    });
  }
});
