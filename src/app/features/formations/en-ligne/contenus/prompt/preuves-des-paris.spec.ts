import { formationMontee } from '../../../../../../testing/formations/formation-montee';
import {
  NIVEAUX_DU_PROMPT,
  parisDe,
  parisMontes,
} from '../../../../../../testing/formations/paris-montes';
import type { SlugDeFormation } from '../../../../../core/config/formations-en-ligne';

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

    for (const attendu of ['39 %', '15 modèles', '9 mai 2025', 'simulés']) {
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

  for (const slug of NIVEAUX_DU_PROMPT) {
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
