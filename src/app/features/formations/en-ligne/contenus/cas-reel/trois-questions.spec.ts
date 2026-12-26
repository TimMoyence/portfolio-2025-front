import { etapesMontees } from '../../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../../testing/formations/hypotheses-montees';
import { poserDansLaPage } from '../../../../../../testing/formations/repondre-dans-la-page';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';
import {
  cheminDeLaFormation,
  dureeDeLaFormation,
  formationEnLigne,
} from '../../../../../core/config/formations/formations-en-ligne';
import { jsonLdDeLaPage } from '../../../../../core/seo/json-ld';
import { METADONNEES_DU_SITE } from '../../../../../core/seo/site-servi';
import { FORMATIONS } from '../../../catalogue/formations-list.data';
import { CONTENUS } from '../contenus';

const CONSIGNE =
  'Posez votre hypothèse, puis lisez la réponse\u00a0: chaque résultat s’ouvre sous votre réponse. Rien n’est noté.';

const ETUDE = /La mesure\u00a0:|lisez la mesure|Ce que vaut cette pratique|L’étude en détail/;

const FORMATIONS_A_CAS_REEL = [
  {
    slug: 'automatiser-avec-ia',
    minutes: 30,
    atelier: 'Atelier · encore 15 min',
    questions: {
      'regle-verifiable': /500\u00a0euros|numéro de commande/,
      'place-du-doute': /vous ne voyez pas/,
      'consigne-cachee': /sans votre accord/,
    },
    reponses:
      /à vérifier|troisième|hésit|consigne cachée|ce qu’elle garde|décision|accord|unsure|hesitat|hidden|what it keeps|decision|approval/i,
  },
  {
    slug: 'audit-seo-diy',
    minutes: 25,
    atelier: 'Atelier · encore 13 min',
    questions: {
      'peu-montree': /^Le contenu/,
      'mal-placee': /^Le contenu/,
      'peu-choisie': /^Le titre/,
    },
    reponses: /titre|contenu|\btitles?\b|\bcontents?\b/i,
  },
  {
    slug: 'prouver-son-code-avec-une-ia',
    minutes: 35,
    atelier: 'Atelier · encore 18 min',
    questions: {
      'exemple-attendu': /Elle doit s’afficher/,
      'rouge-d-abord': /échoué.*avant/,
      'sortie-montree': /commande lancée et sa sortie/,
    },
    reponses:
      /éch(?:ou|ec)|exemple|résultat attendu|sortie|commande|\bfail|example|expected result|output|command/i,
  },
] as const;

const pageDe = (slug: (typeof FORMATIONS_A_CAS_REEL)[number]['slug']) => {
  const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === cheminDeLaFormation(slug));
  if (page === undefined) throw new Error(`${slug} : page absente des métadonnées`);
  return page;
};

const feuilles = (valeur: unknown): readonly string[] =>
  valeur !== null && typeof valeur === 'object'
    ? Object.values(valeur).flatMap(feuilles)
    : [String(valeur)];

describe('TRQ-1 · essayer avant de lire', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  for (const { slug, minutes, atelier, questions, reponses } of FORMATIONS_A_CAS_REEL) {
    it(`${slug} → Départ, trois hypothèses, Atelier, Le cas réel, Comprendre, Bilan`, async () => {
      const montees = await etapesMontees(slug, '/#etape-5');

      expect(textes(montees.page, '.repere ol a')).toEqual([
        'Départ',
        ...hypothesesDe(slug).map(({ nom }) => nom.replace(/[ \n]+/g, ' ')),
        'Atelier',
        'Le cas réel',
        'Comprendre',
        'Bilan',
      ]);
      expect(montees.etapes().length).toBe(8);
      expect(montees.repere()).toBe(atelier);
    });

    it(`${slug} → la consigne du départ parle de la réponse, jamais de la mesure`, async () => {
      const depart = texteDe((await etapesMontees(slug)).etape());

      expect(depart).toContain(CONSIGNE);
      expect(depart).not.toMatch(ETUDE);
    });

    it(`${slug} → ses trois questions, dans l’ordre, chacune avec la bonne réponse attendue`, () => {
      const hypotheses = hypothesesDe(slug);
      const attendues = Object.entries<RegExp>(questions);

      expect(hypotheses.map(({ pratique }): string => pratique)).toEqual(
        attendues.map(([pratique]) => pratique),
      );
      hypotheses.forEach((hypothese, rang) => {
        const [question] = hypothese.forme === 'curseur' ? [] : hypothese.questions;
        const { nom = '', texte = '' } = question?.options[question.juste] ?? {};
        expect(`${texte}${nom}`).withContext(hypothese.pratique).toMatch(attendues[rang][1]);
      });
    });

    it(`${slug} → ni deux formes voisines, ni la bonne réponse trois fois au même rang`, () => {
      const hypotheses = hypothesesDe(slug);
      const formes = hypotheses.map(({ forme }) => forme);
      const rangs = hypotheses.flatMap((hypothese) =>
        hypothese.forme === 'curseur' ? [] : [hypothese.questions[0].juste],
      );

      expect(formes.length).toBe(3);
      expect(formes.filter((forme, rang) => forme === formes[rang - 1])).toEqual([]);
      expect(new Set(rangs).size).toBeGreaterThan(1);
    });

    it(`${slug} → un cas à refaire et un avant / après, jamais une étude`, async () => {
      const montees = await etapesMontees(slug);
      expect(hypothesesDe(slug).length).toBe(3);
      for (const [rang, hypothese] of hypothesesDe(slug).entries()) {
        await montees.aller(`/#etape-${rang + 2}`);
        await poserDansLaPage(montees, hypothese, 'faux');
        const etape = montees.etape();

        expect(texteDe(etape.querySelector('.hypothese__releve'))).toMatch(
          /^La bonne (?:pratique|réponse)\u00a0:/,
        );
        expect(texteDe(etape)).not.toMatch(ETUDE);
        expect(etape.querySelector('.hypothese__preuves')).toBeNull();
        expect(etape.querySelectorAll('.hypothese__demande').length).toBe(1);
        expect(etape.querySelectorAll('.refaire').length).toBe(1);
      }
    });

    it(`${slug} → rien de ce qui se lit avant ne donne une réponse`, () => {
      const { titre, accroche, promesses } = CONTENUS[slug];
      const carte = FORMATIONS.find(({ link }) => link === cheminDeLaFormation(slug));
      const { fr, en } = pageDe(slug).locales;
      const lus = [
        titre,
        accroche,
        ...promesses,
        ...hypothesesDe(slug).map(({ nom }) => nom),
        carte?.description ?? '',
        ...feuilles(fr),
        ...feuilles(en),
      ];

      expect(lus.length).toBeGreaterThan(20);
      expect(lus.filter((texte) => texte === '')).toEqual([]);
      expect(lus.filter((texte) => reponses.test(texte))).toEqual([]);
    });

    it(`${slug} → ${minutes} min sur la carte, la page, le JSON-LD et les métadonnées, relue le 26 décembre`, async () => {
      const montees = await etapesMontees(slug);
      const carte = FORMATIONS.find(({ link }) => link === cheminDeLaFormation(slug));
      const page = pageDe(slug);

      expect(dureeDeLaFormation(slug)).toBe(`${minutes} min`);
      expect(carte?.duree).toBe(`${minutes} min`);
      expect(texteDe(montees.page.querySelector('.formation__signature'))).toContain(
        `${minutes} min`,
      );
      expect(formationEnLigne(slug).relueLe).toBe('2026-12-26');
      for (const langue of ['fr', 'en']) {
        const cours = jsonLdDeLaPage(METADONNEES_DU_SITE, langue, page).find(
          (bloc) => bloc['@type'] === 'Course',
        );
        expect(cours?.['timeRequired']).toBe(`PT${minutes}M`);
      }
      expect(page.locales['fr']?.description).toContain(`${minutes} minutes`);
      expect(page.locales['en']?.description).toContain(`${minutes}-minute`);
    });
  }

  it('« Choisie » de audit-seo-diy → sa situation dit que les recherches correspondent à la page', () => {
    expect(
      hypothesesDe('audit-seo-diy').find(({ pratique }) => String(pratique) === 'peu-choisie')
        ?.situation,
    ).toContain('des recherches qui lui correspondent');
  });

  it('audit-seo-diy → la leçon d’une page mal placée ne donne pas la réponse de la question suivante', () => {
    const lecon = hypothesesDe('audit-seo-diy').find(
      ({ pratique }) => String(pratique) === 'mal-placee',
    )?.lecon;

    expect(lecon).toContain('Faites d’abord remonter la page');
    expect(lecon).not.toMatch(/puis|ensuite/);
  });

  it('audit-seo-diy → chaque cas, premier ou à refaire, dit ses chiffres inventés', () => {
    const situations = hypothesesDe('audit-seo-diy').flatMap(({ situation, refaire }) => [
      situation,
      refaire.situation,
    ]);

    expect(situations.length).toBe(6);
    expect(situations.filter((situation) => !/inventés? pour l’exercice/.test(situation))).toEqual(
      [],
    );
  });

  it('audit-seo-diy → l’explication et la méthode font lire les recherches avant d’accuser le titre', () => {
    const { methode, explication = [] } = CONTENUS['audit-seo-diy'];
    const [lecture, conclusion] = methode.aCopier.split('CE QUE J’EN CONCLUS');

    expect(lecture).toContain('Si elles parlent d’autre chose que ma page');
    expect(conclusion).toContain('Bien placée mais peu choisie');
    expect(explication.flatMap(({ paragraphes }) => paragraphes).join(' ')).toContain(
      'Si elles parlent d’autre chose, ne concluez rien sur le titre',
    );
  });

  it('audit-seo-diy, « Le cas réel » → la place et les jours de la page anglaise, sans condamner le titre', async () => {
    const montees = await etapesMontees('audit-seo-diy', '/#etape-6');
    const cas = texteDe(montees.etape());
    const [ensemble, anglaise] = texteDe(montees.etape().querySelector('.cas__piece code')).split(
      'Dont la page anglaise',
    );

    for (const chiffre of ['2\u00a0930 impressions', '3 clics', '10,7']) {
      expect(ensemble).toContain(chiffre);
    }
    expect(cas).toContain('du 18 septembre au 17 décembre 2026');
    expect(anglaise).toContain('2\u00a0098 impressions, 0 clic, position moyenne 6,7');
    expect(anglaise).toContain('1\u00a0981 de ces impressions tombent du 3 au 7 novembre');
    expect(anglaise).not.toContain('10,7');
    expect(cas).toContain('forum WordPress');
    expect(cas).toContain('Je ne peux pas dire que le titre a échoué');
    expect(cas).toContain('je ne peux pas le prouver');
    expect(cas).not.toContain('Vers la dixième place');
  });
});
