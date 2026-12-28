import { etapesMontees } from '../../../../../testing/formations/etapes-montees';

describe('ETP-2 · où j’en suis et combien il reste', () => {
  for (const [slug, numero, repere] of [
    ['prompt-grand-public', 1, 'Départ · 25 min'],
    ['prompt-grand-public', 3, 'Hypothèse 2 sur 6 · encore 20 min'],
    ['prompt-grand-public', 4, 'Hypothèse 3 sur 6 · encore 17 min'],
    ['prompt-grand-public', 8, 'Atelier · encore 6 min'],
    ['prompt-grand-public', 9, 'Bilan'],
    ['automatiser-avec-ia', 6, 'Le cas réel · encore 12 min'],
    ['automatiser-avec-ia', 7, 'Comprendre · encore 8 min'],
    ['audit-seo-diy', 7, 'Comprendre · encore 7 min'],
    ['prouver-son-code-avec-une-ia', 7, 'Comprendre · encore 9 min'],
    ['prompt-developpeurs', 8, 'Bilan'],
  ] as const) {
    it(`${slug}, étape ${numero} → « ${repere} »`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${numero}`);

      expect(montees.repere()).toBe(repere);
    });
  }

  it('le repère suit l’étape affichée', async () => {
    const montees = await etapesMontees('automatiser-avec-ia');
    await montees.suivre('Commencer');

    expect(montees.repere()).toBe('Hypothèse 1 sur 3 · encore 27 min');
  });
});
