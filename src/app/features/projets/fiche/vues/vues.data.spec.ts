import { largeursServies } from '../../../../../testing/fixtures/largeurs-servies';
import { ETIQUETTE_EN_LIGNE, REALISATIONS } from '../../realisations.data';
import { INTERIEURS } from './vues.data';

describe('FIC-1 · les vues d un projet', () => {
  it('FIC-1 · appartiennent à une réalisation publiée', () => {
    const publies = REALISATIONS.map(({ slug }) => slug);

    expect(Object.keys(INTERIEURS).filter((slug) => !publies.includes(slug))).toEqual([]);
  });

  it('FIC-1 · chaque projet en ligne se montre, sauf ce site, que le visiteur lit déjà', () => {
    const sansVue = REALISATIONS.filter(
      ({ slug, etiquettes }) => etiquettes.includes(ETIQUETTE_EN_LIGNE) && !INTERIEURS[slug],
    );

    expect(sansVue.map(({ slug }) => slug)).toEqual(['asilidesign']);
  });

  for (const [slug, interieur] of Object.entries(INTERIEURS)) {
    it(`FIC-1 · ${slug} : chaque fichier annoncé existe à sa largeur`, async () => {
      const annonces = (interieur?.vues ?? []).flatMap(({ dossier, largeurs }) =>
        largeurs.map((largeur) => [`${dossier}/${largeur}.webp`, largeur] as const),
      );

      expect(annonces.length).toBeGreaterThan(0);
      expect(await largeursServies(annonces)).toEqual(annonces);
    });
  }
});
