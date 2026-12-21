import { formationServie } from '../../../../../testing/formations/formation-servie';
import { texteDe } from '../../../../../testing/texte/textes-dom';

const conditionsLues = async (): Promise<readonly string[]> => {
  const page = await formationServie('prouver-son-code-avec-une-ia');
  return [...page.querySelectorAll('li')].map(texteDe);
};

const conditionSur = async (sujet: string): Promise<string> =>
  (await conditionsLues()).find((condition) => condition.includes(sujet)) ?? '';

describe('FOR-7 · la page dit ce qui plafonnait ses notes', () => {
  it('« Contredire » : l’outil demandé manquait sans le plugin, 0,00 était joué d’avance', async () => {
    const condition = await conditionSur('«\u00a0Contredire un cahier des charges\u00a0»');

    expect(condition).toContain('que seul le plugin fournit');
    expect(condition).toContain('la note ne pouvait être que 0,00');
  });

  it('« Retrouver un calcul » : sans le plugin, l’IA a trouvé à chaque fois, sans pouvoir dépasser 0,60', async () => {
    const condition = await conditionSur('«\u00a0Retrouver un calcul\u00a0»');

    expect(condition).toContain('trois fois sur trois');
    expect(condition).toContain('ne pouvait pas dépasser 0,60');
  });

  it('dit que chaque demande a un critère jugé par une seconde IA', async () => {
    expect(await conditionSur('j’ai écrit les critères moi-même')).toContain(
      'Dans chaque demande, un critère est jugé par une seconde IA',
    );
  });

  it('ne cache pas le premier rejeu, moins bon que le second', async () => {
    expect(await conditionSur('rejoué seul')).toContain('après un premier rejeu à 0,60');
  });
});
