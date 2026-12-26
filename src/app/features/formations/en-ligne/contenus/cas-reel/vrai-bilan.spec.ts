import { TestBed } from '@angular/core/testing';
import QUESTIONS_SERVIES from '../../../../../../../contrat/hypotheses-servies.gen.json';
import type { createAtelierPortStub } from '../../../../../../testing/factories/formations/atelier.factory';
import {
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../../testing/formations/etapes-montees';
import { hypothesesDe, type Issue } from '../../../../../../testing/formations/hypotheses-montees';
import {
  poserDansLaPage,
  refaireDansLaPage,
} from '../../../../../../testing/formations/repondre-dans-la-page';
import { textes } from '../../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../../../../core/ports/atelier.port';

const A_CAS_REEL = [
  'automatiser-avec-ia',
  'audit-seo-diy',
  'prouver-son-code-avec-une-ia',
] as const;
const BILAN = '/#etape-8';

const envois = (): readonly unknown[] =>
  (
    TestBed.inject(ATELIER_PORT) as ReturnType<typeof createAtelierPortStub>
  ).compter.calls.allArgs();

async function jouer(
  slug: SlugDeFormation,
  passages: readonly (readonly [avant: Issue, apres?: Issue])[],
): Promise<EtapesMontees> {
  expect(hypothesesDe(slug).length).toBe(3);
  const montees = await etapesMontees(slug);
  for (const [rang, [avant, apres]] of passages.entries()) {
    const hypothese = hypothesesDe(slug)[rang];
    await montees.aller(`/#etape-${rang + 2}`);
    await poserDansLaPage(montees, hypothese, avant);
    if (apres !== undefined) await refaireDansLaPage(montees, hypothese, apres);
  }
  return montees;
}

const etats = (montees: EtapesMontees): readonly string[] =>
  textes(montees.etape(), '.points li strong');

const actions = (montees: EtapesMontees): readonly string[] =>
  textes(montees.etape(), '.points li a');

describe('TRQ-2 · un vrai bilan', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  for (const slug of A_CAS_REEL) {
    it(`${slug}, deux cas refaits justes, un faux → deux « Acquis », un « À revoir » avec « Revoir »`, async () => {
      const montees = await jouer(slug, [
        ['faux', 'juste'],
        ['juste', 'juste'],
        ['juste', 'faux'],
      ]);
      await montees.aller(BILAN);

      expect(etats(montees)).toEqual(['Acquis', 'Acquis', 'À revoir']);
      expect(actions(montees)).toEqual(['Revoir']);
    });

    it(`${slug}, une réponse juste sans cas refait → « Acquis », les autres « Pas encore fait » avec « Y répondre »`, async () => {
      const montees = await jouer(slug, [['juste']]);
      await montees.aller(BILAN);

      expect(etats(montees)).toEqual(['Acquis', 'Pas encore fait', 'Pas encore fait']);
      expect(actions(montees)).toEqual(['Y répondre', 'Y répondre']);
    });

    it(`${slug} → un envoi par premier essai refait, deux oui ou non et la question, rien d’autre`, async () => {
      await jouer(slug, [
        ['faux', 'juste'],
        ['juste', 'faux'],
        ['juste', 'juste'],
      ]);
      const [premiere, deuxieme, troisieme] = hypothesesDe(slug).map(({ pratique }) => pratique);

      expect(envois()).toEqual([
        [slug, { question: premiere, avant: false, apres: true }],
        [slug, { question: deuxieme, avant: true, apres: false }],
        [slug, { question: troisieme, avant: true, apres: true }],
      ]);
    });

    it(`${slug}, second essai puis page rechargée → aucun envoi de plus`, async () => {
      const montees = await jouer(slug, [['faux', 'faux']]);
      await montees.presser('Réessayer');
      await refaireDansLaPage(montees, hypothesesDe(slug)[0], 'faux');

      expect(envois().length).toBe(1);

      await etapesRouvertes(slug, '/#etape-2');

      expect(envois()).toEqual([]);
    });

    it(`${slug} → le serveur compte exactement ses trois questions`, () => {
      const servies = QUESTIONS_SERVIES as Readonly<Record<string, Readonly<Record<string, true>>>>;

      expect(new Set(Object.keys(servies[slug] ?? {}))).toEqual(
        new Set(hypothesesDe(slug).map(({ pratique }): string => pratique)),
      );
      expect(Object.keys(servies[slug] ?? {}).length).toBe(3);
    });
  }
});
