import { ETOILES } from './etoiles';
import {
  ecrireLeLien,
  etoilesManquantes,
  limiterLeNom,
  lireLeLien,
  nomPropre,
} from './lien-de-constellation';

describe('MIE-2 · le lien porte toute la constellation', () => {
  it('MIE-2 · étoiles 3, 7, 12, 21 et « Le Voilier »', () => {
    const voilier = { nom: 'Le Voilier', trace: [3, 7, 12, 21] };

    expect(ecrireLeLien(voilier)).toBe('constellation=1.03071221.TGUgVm9pbGllcg');
    expect(lireLeLien('constellation=1.03071221.TGUgVm9pbGllcg')).toEqual(voilier);
  });

  it('MIE-2 · le plus long tracé et le plus long nom font l aller et le retour', () => {
    const longue = {
      nom: '🌟'.repeat(40),
      trace: Array.from({ length: 60 }, (_, rang) => rang % 40),
    };

    expect(lireLeLien(ecrireLeLien(longue))).toEqual(longue);
  });

  it('MIE-3 · un autre fragment n est pas lu, un écart rend null', () => {
    expect(lireLeLien(null)).toBeUndefined();
    expect(lireLeLien('guide-titre')).toBeUndefined();
    expect(lireLeLien('constellation=1.03071221.TGUgVm9pbGllch')).toBeNull();
    expect(lireLeLien(`constellation=1.030712.${'A'.repeat(500)}`)).toBeNull();
  });
});

describe('MIE-1 · le nom et le nombre d étoiles', () => {
  for (const [saisie, propre] of [
    ['  Le \n  Voilier ', 'Le Voilier'],
    ['Le \u202eVoilier\u0007', 'Le Voilier'],
    ['a \u200b b', 'a b'],
    ['👩\u200d🚀', '👩\u200d🚀'],
    ['\u200d', ''],
    ['\u3164\ufe0f', ''],
  ]) {
    it(`${JSON.stringify(saisie)} devient ${JSON.stringify(propre)}`, () => {
      expect(nomPropre(saisie)).toBe(propre);
    });
  }

  it('MIE-1 · une saisie au nom assez court reste telle quelle', () => {
    expect(limiterLeNom(`${' '.repeat(40)}Nord`)).toBe(`${' '.repeat(40)}Nord`);
  });

  it('MIE-1 · un émoji compte pour un caractère', () => {
    expect(limiterLeNom('🌟'.repeat(41))).toBe('🌟'.repeat(40));
  });

  it('MIE-1 · seules les étoiles différentes comptent, parmi quarante', () => {
    expect(ETOILES.length).toBe(40);
    expect([[], [3], [3, 7, 3], [3, 7, 12]].map(etoilesManquantes)).toEqual([3, 2, 1, 0]);
  });
});
