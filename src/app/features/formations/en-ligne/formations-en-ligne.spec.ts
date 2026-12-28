import {
  cheminDeLaFormation,
  dureeDeLaFormation,
  formationEnLigne,
  type SlugDeFormation,
} from '../../../core/config/formations/formations-en-ligne';
import { resoudreLEpreuve } from './atelier/anti-robot/preuve-de-calcul';

describe('la fiche d’une formation en ligne', () => {
  it('rend son chemin, sa durée et sa date de relecture', () => {
    expect(cheminDeLaFormation('automatiser-avec-ia')).toBe('/formations/automatiser-avec-ia');
    expect(dureeDeLaFormation('automatiser-avec-ia')).toBe('30 min');
    expect(formationEnLigne('automatiser-avec-ia').relueLe).toBe('2026-12-26');
  });

  it('refuse une formation absente du site', () => {
    expect(() => formationEnLigne('inconnue' as SlugDeFormation)).toThrowError(
      'inconnue : formation absente du site',
    );
  });
});

describe('resoudreLEpreuve', () => {
  it('rend le premier nombre dont l’empreinte commence par assez de bits nuls', async () => {
    expect(await resoudreLEpreuve({ jeton: 'jeton', difficulte: 0 })).toBe(0);
    const solution = await resoudreLEpreuve({ jeton: 'jeton', difficulte: 10 });
    const bits = async (nombre: number): Promise<number> => {
      const empreinte = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(`jeton:${nombre}`),
      );
      return [...new Uint8Array(empreinte)]
        .map((octet) => octet.toString(2).padStart(8, '0'))
        .join('')
        .indexOf('1');
    };

    expect(await bits(solution)).toBeGreaterThanOrEqual(10);
    const precedents = await Promise.all(Array.from({ length: solution }, (_, n) => bits(n)));
    expect(precedents.filter((nombre) => nombre >= 10)).toEqual([]);
  });
});
