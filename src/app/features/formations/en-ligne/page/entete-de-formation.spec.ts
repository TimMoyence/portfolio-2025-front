import { formationMontee } from '../../../../../testing/formations/formation-montee';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import { jsonLdDeLaPage } from '../../../../core/seo/json-ld';
import { METADONNEES_DU_SITE } from '../../../../core/seo/site-servi';
import { FORMATIONS } from '../../catalogue/formations-list.data';

const CHEMIN = '/formations/automatiser-avec-ia';

describe('GAB-2 · le titre, l’auteur, la durée et la date de relecture', () => {
  it('un seul titre principal, l’auteur lié à sa présentation, la durée et la date en français', () => {
    const page = formationMontee('automatiser-avec-ia');

    expect(page.querySelectorAll('h1').length).toBe(1);
    const signature = page.querySelector('.formation__signature');
    expect(texteDe(signature)).toBe('Tim Moyence · 25 min · relu le 19 décembre 2026');
    expect(signature?.querySelector('a')?.getAttribute('href')).toBe('/presentation');
    expect(texteDe(signature?.querySelector('a'))).toBe('Tim Moyence');
  });

  it('la page anglaise écrit la date en anglais', () => {
    const signature = texteDe(
      formationMontee('automatiser-avec-ia', 'en').querySelector('.formation__signature'),
    );

    expect(signature).toContain('December 19, 2026');
    expect(signature).not.toContain('19/12/2026');
  });

  it('la carte du catalogue lit la même durée', () => {
    const carte = FORMATIONS.find(({ link }) => link === CHEMIN);

    expect(carte?.meta.map(({ value }) => value)).toContain('25 min');
  });

  for (const langue of ['fr', 'en']) {
    it(`le JSON-LD (${langue}) lit la même durée et la même date`, () => {
      const page = METADONNEES_DU_SITE.pages.find(({ path }) => path === CHEMIN);
      const cours = jsonLdDeLaPage(METADONNEES_DU_SITE, langue, page).find(
        (bloc) => bloc['@type'] === 'Course',
      );

      expect(cours?.['timeRequired']).toBe('PT25M');
      expect(cours?.['dateModified']).toBe('2026-12-19');
      expect(cours?.['duration']).toBeUndefined();
    });
  }
});
