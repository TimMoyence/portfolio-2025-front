import { formationServie } from '../../../../../../testing/formations/formation-servie';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';

describe('FOR-2 · votre site est-il trouvé ?', () => {
  it('part des chiffres Search Console du site, avec leur période', async () => {
    const page = await formationServie('audit-seo-diy');
    const cas = texteDe(page.querySelector('.cas'));

    expect(textes(page, 'h1')).toEqual(['Votre site est-il trouvé\u00a0?']);
    for (const chiffre of [
      '2\u00a0930 impressions',
      '3 clics',
      '10,7',
      'du 18 septembre au 17 décembre 2026',
    ]) {
      expect(cas).toContain(chiffre);
    }
    expect(texteDe(page.querySelector('app-atelier'))).toContain(
      'écrivez un nouveau titre de 60 caractères au plus',
    );
  });

  it('ne reprend aucune promesse sans source de l’ancienne page', async () => {
    const texte = texteDe(await formationServie('audit-seo-diy'));

    expect(texte).toContain('Search Console');
    expect(texte).not.toMatch(/7 points|40\+ audits|1 client sur 4|test d’optimisation mobile/i);
  });
});
