import { reseauLent } from './debit';

const recu = (transferSize: number, responseStart: number, responseEnd: number) => ({
  transferSize,
  responseStart,
  responseEnd,
});

describe('reseauLent', () => {
  for (const { nom, receptions, lent } of [
    { nom: 'rien de reçu', receptions: [], lent: false },
    { nom: '2,9 Mbit/s', receptions: [recu(362_500, 0, 1000)], lent: true },
    { nom: '3 Mbit/s tout juste', receptions: [recu(375_000, 0, 1000)], lent: false },
    {
      nom: 'deux fichiers qui se recouvrent à moitié, 2,7 Mbit/s',
      receptions: [recu(250_000, 0, 1000), recu(250_000, 500, 1500)],
      lent: true,
    },
    {
      nom: 'un petit fichier reçu hors de la fenêtre',
      receptions: [recu(200_000, 0, 400), recu(40_000, 400, 9000)],
      lent: false,
    },
  ]) {
    it(`RES-2 · ${nom} → ${lent ? 'lent' : 'pas lent'}`, () => {
      expect(reseauLent(receptions)).toBe(lent);
    });
  }
});
