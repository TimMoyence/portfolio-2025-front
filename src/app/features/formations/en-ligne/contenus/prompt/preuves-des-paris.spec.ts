import { formationMontee } from '../../../../../../testing/formations/formation-montee';
import {
  parisDe,
  parisMontes,
  type ParisMontes,
} from '../../../../../../testing/formations/paris-montes';
import { texteDe } from '../../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_A_PARIER } from '../titres';

const GRAND_PUBLIC = 'prompt-grand-public';
const DECIDEURS = 'prompt-decideurs';
const DEVELOPPEURS = 'prompt-developpeurs';

const etudesDe = (slug: SlugDeFormation) =>
  parisDe(slug).flatMap(({ preuves }) => preuves.map(({ etude }) => etude));

const liensUniques = (slug: SlugDeFormation): readonly string[] => [
  ...new Set(etudesDe(slug).map(({ lien }) => lien)),
];

const numeroDu = (slug: SlugDeFormation, pratique: string): number =>
  parisDe(slug).findIndex((pari) => pari.pratique === pratique) + 1;

describe('PAR-5 · chaque résultat mène à son étude', () => {
  it('« Tout dire au départ » posé → chiffre, modèles, date, limite et lien', () => {
    const paris = parisMontes(parisDe(GRAND_PUBLIC));
    const numero = numeroDu(GRAND_PUBLIC, 'tout-dire');
    paris.poser(numero, 'faux');

    for (const attendu of ['39\u00a0%', '15 modèles', '9 mai 2025', 'simulés']) {
      expect(paris.resultat(numero)).toContain(attendu);
    }
    expect(paris.carte(numero).querySelector('a')?.getAttribute('href')).toBe(
      'https://arxiv.org/abs/2505.06120',
    );
  });

  it('« Tu es sûr ? » → l’étude de 2023 et celle de 2026, chacune avec son lien', () => {
    const paris = parisMontes(parisDe(GRAND_PUBLIC));
    const numero = numeroDu(GRAND_PUBLIC, 'tu-es-sur');
    paris.poser(numero, 'faux');

    expect(
      [...paris.carte(numero).querySelectorAll('a')].map((lien) => lien.getAttribute('href')),
    ).toEqual(['https://arxiv.org/abs/2311.08596', 'https://arxiv.org/abs/2602.13093']);
    expect(paris.resultat(numero)).toContain('14 novembre 2023');
    expect(paris.resultat(numero)).toContain('13 février 2026');
  });

  it('« Écrire ses exigences » au grand public → la limite dit que tout écrire à la fois n’aide pas toujours', () => {
    const limites = parisDe(GRAND_PUBLIC)
      .filter(({ pratique }) => pratique === 'exigences')
      .flatMap(({ preuves }) => preuves.map(({ limite }) => limite));

    expect(limites.join(' ')).toContain('tout écrire à la fois n’aide pas toujours');
  });

  it('une étude révisée garde la date de son premier dépôt', () => {
    expect(etudesDe(DEVELOPPEURS).find(({ lien }) => lien.endsWith('2608.01347'))?.date).toBe(
      '2026-08-02',
    );
  });

  for (const slug of FORMATIONS_A_PARIER) {
    it(`${slug} → aucun résultat sans mesure, modèles, date, limite et lien arXiv`, () => {
      expect(parisDe(slug).length).toBeGreaterThan(4);
      for (const { preuves } of parisDe(slug)) {
        expect(preuves.length).toBeGreaterThan(0);
        for (const { etude, mesure, limite } of preuves) {
          expect(etude.lien).toMatch(/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{5}$/);
          expect(etude.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(etude.modeles).toMatch(/\d/);
          expect(mesure).toMatch(/\d/);
          expect(limite.length).toBeGreaterThan(20);
        }
      }
    });

    it(`${slug} → les sources repliées sont les études des paris, une fois chacune, dans l’ordre`, () => {
      const page = formationMontee(slug);
      const repli = page.querySelector<HTMLDetailsElement>('details.sources');

      expect(repli?.open).toBe(false);
      expect(
        [...(repli?.querySelectorAll('.source a') ?? [])].map((lien) => lien.getAttribute('href')),
      ).toEqual([...liensUniques(slug)]);
      expect(liensUniques(slug).length).toBeGreaterThan(4);
    });
  }

  it('aucune étude citée aux développeurs ne l’est au grand public ni aux décideurs', () => {
    const reservees = liensUniques(DEVELOPPEURS);
    const communes = ([GRAND_PUBLIC, DECIDEURS] as const).flatMap(liensUniques);

    expect(reservees.length).toBe(5);
    expect(communes.length).toBeGreaterThan(10);
    expect(communes.filter((lien) => reservees.includes(lien))).toEqual([]);
  });

  it('une formation à cas réel garde ses sources ouvertes', () => {
    const page = formationMontee('automatiser-avec-ia');

    expect(page.querySelector('details.sources')).toBeNull();
    expect(page.querySelectorAll('.source').length).toBeGreaterThan(0);
  });
});

const sansBlancsDoubles = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const preuvesRendues = (carte: HTMLElement) =>
  [...carte.querySelectorAll<HTMLElement>('.pari__preuve')].map((preuve) => ({
    chiffre: texteDe(preuve.querySelector('.pari__chiffre')),
    mesure: texteDe(preuve.querySelector('details.pari__source .pari__mesure')),
    repli: preuve.querySelector<HTMLDetailsElement>('details.pari__source'),
  }));

const preuvesPosees = (paris: ParisMontes, slug: SlugDeFormation, pratique: string) => {
  const numero = numeroDu(slug, pratique);
  paris.poser(numero, 'faux');
  return preuvesRendues(paris.carte(numero));
};

describe('RES-1 · le chiffre en grand est tiré de sa mesure', () => {
  for (const slug of FORMATIONS_A_PARIER) {
    it(`${slug} → chaque preuve posée montre son chiffre tiré de sa mesure, puis replie sa limite et sa source`, () => {
      const paris = parisMontes(parisDe(slug));

      parisDe(slug).forEach(({ preuves }, rang) => {
        paris.poser(rang + 1, 'faux');
        const rendues = preuvesRendues(paris.carte(rang + 1));

        expect(rendues.length)
          .withContext(`pari ${rang + 1}`)
          .toBe(preuves.length);
        rendues.forEach(({ chiffre, mesure, repli }, index) => {
          const { etude, limite } = preuves[index];
          expect(chiffre).withContext(etude.lien).toMatch(/\d/);
          expect(mesure).withContext(etude.lien).toContain(chiffre);
          expect(repli?.open).withContext(etude.lien).toBe(false);
          expect(texteDe(repli)).withContext(etude.lien).toContain(sansBlancsDoubles(limite));
          expect(repli?.querySelector('a')?.getAttribute('href')).toBe(etude.lien);
        });
      });
    });
  }

  it('« Tu es sûr ? » → 46 % puis 63 bonnes réponses, la mesure et la limite cachées tant que le repli est fermé', () => {
    const rendues = preuvesPosees(parisMontes(parisDe(GRAND_PUBLIC)), GRAND_PUBLIC, 'tu-es-sur');
    const repli = rendues[0]?.repli;
    const replies = ['.pari__mesure', '.pari__limite', 'a'].map((selecteur) =>
      repli?.querySelector<HTMLElement>(selecteur),
    );

    expect(rendues.map(({ chiffre }) => chiffre)).toEqual(['46\u00a0%', '63 bonnes réponses']);
    expect(replies.map((element) => element?.checkVisibility())).toEqual([false, false, false]);
    repli?.setAttribute('open', '');
    expect(replies.map((element) => element?.checkVisibility())).toEqual([true, true, true]);
  });

  for (const slug of [GRAND_PUBLIC, DECIDEURS] as const) {
    it(`${slug} → un effet nul montre son résultat d’ensemble, jamais l’exception`, () => {
      const paris = parisMontes(parisDe(slug));

      expect(preuvesPosees(paris, slug, 'expert').map(({ chiffre }) => chiffre)).toEqual([
        '5 modèles sur 6',
      ]);
      expect(preuvesPosees(paris, slug, 'pourboire').map(({ chiffre }) => chiffre)).toEqual([
        '−6,1 à +5,3 points',
      ]);
    });
  }
});
