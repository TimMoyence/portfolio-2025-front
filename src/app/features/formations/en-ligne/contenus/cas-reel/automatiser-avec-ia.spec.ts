import { formationServie } from '../../../../../../testing/formations/formation-servie';
import { texteDe, textes } from '../../../../../../testing/texte/textes-dom';

describe('FOR-1 · automatiser une tâche sans perdre la main', () => {
  it('part de l’édition bloquée du 13 novembre 2026, avec son refus et le projet', async () => {
    const page = await formationServie('automatiser-avec-ia');

    expect(textes(page, 'h1')).toEqual(['Automatiser une tâche sans perdre la main']);
    expect(page.querySelector('.cas time')?.getAttribute('datetime')).toBe('2026-11-13');
    expect(texteDe(page.querySelector('.cas__piece code'))).toBe(
      'sujet non vérifié\u00a0: article sans lien publiable',
    );
    expect(texteDe(page.querySelector('.cas'))).toContain(
      'Le matin où ma veille a choisi un mail sans lien',
    );
    expect(texteDe(page.querySelector('.cas'))).toContain('Le contrôle final reste en place');
    expect(page.querySelector('.cas a')?.getAttribute('href')).toBe('/projets/morning-brief');
    expect(texteDe(page.querySelector('app-atelier'))).toContain(
      'une IA trie ces cinq messages et choisit ceux qui entrent dans votre note du jour',
    );
  });

  it('ne promet ni gain de temps sans mesure, ni prix d’outil', async () => {
    const texte = texteDe(await formationServie('automatiser-avec-ia'));

    expect(texte).toContain('Morning-Brief');
    expect(texte).not.toMatch(/25 min à 3 min|2 ?h(?:eures)? par jour|\d ?(?:€|\$|euros)/i);
  });
});
