import { retourApresConnexion } from './vers-la-connexion';

describe('MIE-2 · l adresse de retour ne porte jamais le fragment', () => {
  for (const [quittee, returnUrl] of [
    ['/#constellation=1.03071221.TGUgVm9pbGllcg', '/'],
    ['/formations?niveau=1#programme', '/formations?niveau=1'],
    ['/dashboard', '/dashboard'],
  ]) {
    it(`${quittee} → ${returnUrl}`, () => {
      expect(retourApresConnexion(quittee)).toEqual({ queryParams: { returnUrl } });
    });
  }
});
