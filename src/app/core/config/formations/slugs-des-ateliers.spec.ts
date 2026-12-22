import ATELIERS_SERVIS from '../../../../../contrat/ateliers-servis.gen.json';
import { routes } from '../../../app.routes';
import { FORMATIONS_EN_LIGNE, slugDuRefaire } from './formations-en-ligne';

const A_REFAIRE = /-refaire$/;

describe('ETA-5 · un atelier à refaire n’est pas une formation', () => {
  it('slugDuRefaire(« automatiser-avec-ia ») → « automatiser-avec-ia-refaire »', () => {
    expect(slugDuRefaire('automatiser-avec-ia')).toBe('automatiser-avec-ia-refaire');
  });

  it('chaque formation du site → son atelier à refaire est servi en français et en anglais', () => {
    expect(FORMATIONS_EN_LIGNE.length).toBeGreaterThan(5);
    for (const { slug } of FORMATIONS_EN_LIGNE) {
      const refaire = ATELIERS_SERVIS[slugDuRefaire(slug)];
      expect(slugDuRefaire(slug)).withContext(slug).toBe(`${slug}-refaire`);
      expect(refaire.fr.consigne).withContext(slug).not.toBe(ATELIERS_SERVIS[slug].fr.consigne);
      expect(refaire.en.consigne).withContext(slug).not.toBe(ATELIERS_SERVIS[slug].en.consigne);
    }
  });

  it('formations et routes → jamais un atelier à refaire', () => {
    const chemins = routes.map(({ path }) => path ?? '');

    expect(chemins).toContain('formations/automatiser-avec-ia');
    expect(
      FORMATIONS_EN_LIGNE.map(({ slug }) => slug).filter((slug) => A_REFAIRE.test(slug)),
    ).toEqual([]);
    expect(chemins.filter((chemin) => A_REFAIRE.test(chemin))).toEqual([]);
  });
});
