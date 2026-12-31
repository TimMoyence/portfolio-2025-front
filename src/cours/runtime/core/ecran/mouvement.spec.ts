import { prefereMouvementReduit, REQUETE_MOUVEMENT_REDUIT } from './mouvement';

describe('préférences d écran', () => {
  for (const matches of [true, false]) {
    it(`mouvement réduit : interroge sa requête et rend ${matches}`, () => {
      const interrogation = spyOn(window, 'matchMedia').and.returnValue({
        matches,
      } as MediaQueryList);

      expect(prefereMouvementReduit()).toBe(matches);
      expect(interrogation).toHaveBeenCalledWith(REQUETE_MOUVEMENT_REDUIT);
    });
  }
});
