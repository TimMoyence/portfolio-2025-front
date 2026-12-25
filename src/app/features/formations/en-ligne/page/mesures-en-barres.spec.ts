import { formationMontee } from '../../../../../testing/formations/formation-montee';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';

const PROUVER = 'prouver-son-code-avec-une-ia';

function mesuresDe(slug: SlugDeFormation): {
  readonly page: HTMLElement;
  readonly paires: readonly HTMLElement[];
} {
  const page = formationMontee(slug);
  return { page, paires: [...page.querySelectorAll<HTMLElement>('.mesures__paire')] };
}

function paireAffichee(debut: string): HTMLElement {
  const { page, paires } = mesuresDe(PROUVER);
  document.body.append(page);
  page.querySelectorAll<HTMLElement>('[data-etape]').forEach((etape) => {
    etape.hidden = false;
  });
  return (
    paires.find((paire) => texteDe(paire.querySelector('.mesures__intitule')).startsWith(debut)) ??
    document.createElement('div')
  );
}

const partsDuRail = (paire: HTMLElement): readonly number[] =>
  [...paire.querySelectorAll('.schema__rail')].map((rail) => {
    const barre = rail.querySelector('.schema__barre');
    return (barre?.getBoundingClientRect().width ?? NaN) / rail.getBoundingClientRect().width;
  });

describe('SCH-2 · les mesures se comparent d’un coup d’œil', () => {
  it('chaque ligne du tableau a sa paire de barres, mêmes intitulés, mêmes valeurs, et le tableau reste', () => {
    const { page, paires } = mesuresDe(PROUVER);
    const lignes = [...page.querySelectorAll('table.mesures tbody tr')];

    expect(lignes.length).toBe(7);
    expect(
      paires.map((paire) => [
        texteDe(paire.querySelector('.mesures__intitule')),
        ...textes(paire, '.schema__valeur'),
      ]),
    ).toEqual(lignes.map((ligne) => textes(ligne as HTMLElement, 'th, td')));
    expect(paires.map((paire) => textes(paire, '.schema__nom'))).toEqual(
      lignes.map(() => ['Avec le plugin', 'Sans le plugin']),
    );
  });

  it('« Corriger un bug réel » → 0,90 avec, 0,00 sans, sur l’échelle de 0 à 1', () => {
    const paire = paireAffichee('Corriger un bug réel');

    expect(textes(paire, '.schema__valeur')).toEqual(['0,90', '0,00']);
    expect(partsDuRail(paire)[0]).toBeCloseTo(0.9, 2);
    expect(partsDuRail(paire)[1]).toBe(0);
  });

  it('« Répondre à une simple question de lecture » → deux barres pleines', () => {
    const paire = paireAffichee('Répondre à une simple question');

    expect(textes(paire, '.schema__valeur')).toEqual(['1,00', '1,00']);
    expect(partsDuRail(paire)).toEqual([1, 1]);
  });

  for (const slug of ['automatiser-avec-ia', 'audit-seo-diy'] as const) {
    it(`${slug}, sans tableau → aucune barre`, () => {
      const { page, paires } = mesuresDe(slug);

      expect(page.querySelector('table.mesures')).toBeNull();
      expect(paires).toEqual([]);
      expect(page.querySelector('.schema')).toBeNull();
    });
  }
});
