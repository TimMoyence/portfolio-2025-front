import { etapesMontees } from '../../../../../testing/formations/etapes-montees';

describe('ETP-2 · où j’en suis et combien il reste', () => {
  for (const [slug, numero, repere] of [
    ['prompt-grand-public', 1, 'Départ · 25 min'],
    ['prompt-grand-public', 3, 'Hypothèse 2 sur 6 · encore 20 min'],
    ['prompt-grand-public', 4, 'Hypothèse 3 sur 6 · encore 18 min'],
    ['prompt-grand-public', 8, 'Atelier · encore 8 min'],
    ['prompt-grand-public', 9, 'À refaire · encore 5 min'],
    ['prompt-grand-public', 10, 'Bilan'],
    ['automatiser-avec-ia', 3, 'Le cas réel · encore 17 min'],
    ['automatiser-avec-ia', 4, 'Comprendre · encore 13 min'],
    ['audit-seo-diy', 4, 'Comprendre · encore 10 min'],
    ['prouver-son-code-avec-une-ia', 5, 'À refaire · encore 10 min'],
    ['prompt-developpeurs', 9, 'Bilan'],
  ] as const) {
    it(`${slug}, étape ${numero} → « ${repere} »`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${numero}`);

      expect(montees.repere()).toBe(repere);
    });
  }

  it('le repère suit l’étape affichée', async () => {
    const montees = await etapesMontees('automatiser-avec-ia');
    await montees.suivre('Commencer');

    expect(montees.repere()).toBe('Atelier · encore 21 min');
  });
});
