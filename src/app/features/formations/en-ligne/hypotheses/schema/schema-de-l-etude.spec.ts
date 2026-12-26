import {
  hypothesesDe,
  hypothesesMontees,
} from '../../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../../testing/formations/formations-a-etudes';

const nombresDe = (texte: string): readonly number[] =>
  [...texte.matchAll(/\d+(?:,\d+)?/g)].map(([nombre]) => Number(nombre.replace(',', '.')));

const complementACent = (nombre: number): number => Number((100 - nombre).toFixed(2));

const largeurs = (preuve: Element): readonly number[] =>
  [...preuve.querySelectorAll('.schema__barre')].map(
    (barre) => barre.getBoundingClientRect().width,
  );

function preuvesDe(slug: SlugDeFormation, pratique: string): readonly HTMLElement[] {
  const hypotheses = hypothesesDe(slug);
  const montees = hypothesesMontees(hypotheses);
  const numero = hypotheses.findIndex((hypothese) => hypothese.pratique === pratique) + 1;
  montees.poser(numero, 'faux');
  return [...montees.carte(numero).querySelectorAll<HTMLElement>('.hypothese__preuve')];
}

describe('SCH-1 · chaque étude se voit', () => {
  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → aucun schéma avant la réponse, un par preuve après, chaque nombre dessiné dans le texte de l’étude`, () => {
      const hypotheses = hypothesesDe(slug);
      const montees = hypothesesMontees(hypotheses);

      expect(montees.racine.querySelector('.schema')).toBeNull();

      hypotheses.forEach(({ pratique, preuves }, rang) => {
        montees.poser(rang + 1, 'faux');
        const rendues = [...montees.carte(rang + 1).querySelectorAll('.hypothese__preuve')];

        expect(rendues.length).withContext(pratique).toBe(preuves.length);
        for (const preuve of rendues) {
          const cites = nombresDe(texteDe(preuve.querySelector('.hypothese__mesure')));
          const dessines = textes(preuve, '.schema__valeur').flatMap(nombresDe);

          expect(texteDe(preuve.querySelector('.hypothese__sujet')).length)
            .withContext(`${pratique} : de quoi parle le chiffre`)
            .toBeGreaterThan(15);
          expect(preuve.querySelectorAll('.schema').length).withContext(pratique).toBe(1);
          expect(dessines.length).withContext(pratique).toBeGreaterThan(0);
          expect(textes(preuve, '.schema__nom').filter((nom) => nom === '')).toEqual([]);
          expect(
            dessines.filter(
              (nombre) => !cites.includes(nombre) && !cites.includes(complementACent(nombre)),
            ),
          )
            .withContext(`${pratique} : nombres absents de l’étude`)
            .toEqual([]);
        }
      });
    });
  }

  it('critique de code → la phrase entière et 63 contre 37', () => {
    const [preuve] = preuvesDe('ia-contredit-ia-developpeurs', 'relectrice');
    const [ia, humains] = largeurs(preuve);

    expect(
      `${texteDe(preuve.querySelector('.hypothese__chiffre'))} ${texteDe(preuve.querySelector('.hypothese__sujet'))}`,
    ).toBe('63\u00a0% des critiques de l’IA préférées à celles des relecteurs humains');
    expect(textes(preuve, '.schema__valeur')).toEqual(['63\u00a0%', '37\u00a0%']);
    expect(humains).toBeGreaterThan(0);
    expect(ia / humains).toBeCloseTo(63 / 37, 1);
  });

  it('se relire → 95,5 % avant, 89,0 % après', () => {
    const [preuve] = preuvesDe('ia-contredit-ia-developpeurs', 'se-relire');

    expect(textes(preuve, '.schema__valeur')).toEqual(['95,5\u00a0%', '89,0\u00a0%']);
    expect(textes(preuve, '.schema__nom')).toEqual(['Avant relecture', 'Après relecture']);
    expect(largeurs(preuve)[0]).toBeGreaterThan(largeurs(preuve)[1]);
  });

  it('étape par étape → de 20 à 80 % de temps en plus, sans zéro à marquer', () => {
    const [preuve] = preuvesDe('prompt-grand-public', 'reflechis');
    const rail = preuve.querySelector('.schema__rail')?.getBoundingClientRect();
    const barre = preuve.querySelector('.schema__barre')?.getBoundingClientRect();

    expect(textes(preuve, '.schema__valeur')).toEqual(['de 20 à 80\u00a0%']);
    expect(((barre?.left ?? 0) - (rail?.left ?? 0)) / (rail?.width ?? 0)).toBeCloseTo(0.2, 2);
    expect((barre?.width ?? 0) / (rail?.width ?? 0)).toBeCloseTo(0.6, 2);
    expect(preuve.querySelector('.schema__zero')).toBeNull();
  });

  it('pourboire → de −6,1 à +5,3 points, le zéro marqué dans la barre', () => {
    const [preuve] = preuvesDe('prompt-grand-public', 'pourboire');
    const barre = preuve.querySelector('.schema__barre')?.getBoundingClientRect();
    const zero = preuve.querySelector('.schema__zero')?.getBoundingClientRect();

    expect(textes(preuve, '.schema__valeur')).toEqual(['de −6,1 à +5,3\u00a0points']);
    expect(zero?.left).toBeGreaterThan(barre?.left ?? Infinity);
    expect(zero?.left).toBeLessThan(barre?.right ?? 0);
  });

  it('tu es sûr → deux preuves, deux schémas', () => {
    const preuves = preuvesDe('prompt-grand-public', 'tu-es-sur');

    expect(preuves.map((preuve) => textes(preuve, '.schema__valeur'))).toEqual([
      ['46\u00a0%', '54\u00a0%'],
      ['63', '9'],
    ]);
  });
});
