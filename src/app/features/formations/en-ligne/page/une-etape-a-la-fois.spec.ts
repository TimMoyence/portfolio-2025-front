import { saisieDejaPresente } from '../../../../../testing/dom/saisie-deja-presente';
import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { etapesMontees } from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../contenus/contenus';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const TOTAUX: Readonly<Record<SlugDeFormation, number>> = {
  'prompt-grand-public': 10,
  'prompt-decideurs': 10,
  'prompt-developpeurs': 9,
  'ia-contredit-ia-decideurs': 9,
  'ia-contredit-ia-developpeurs': 9,
  'automatiser-avec-ia': 6,
  'audit-seo-diy': 6,
  'prouver-son-code-avec-une-ia': 6,
};

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

describe('ETP-1 · une seule étape affichée', () => {
  for (const [slug, total] of Object.entries(TOTAUX) as [SlugDeFormation, number][]) {
    it(`${slug} → ${total} étapes, seule la première affichée`, async () => {
      const montees = await etapesMontees(slug);

      expect(montees.etapes().length).toBe(total);
      expect(montees.affichees()).toEqual([1]);
      expect(montees.etapes().map(({ dataset }) => dataset['etape'])).toEqual(
        Array.from({ length: total }, (_, rang) => String(rang + 1)),
      );
    });
  }

  it('formation à hypothèses → Départ, chaque hypothèse, Atelier, À refaire, Bilan', async () => {
    const { etapes } = await etapesMontees('prompt-developpeurs');

    expect(etapes().map((etape) => texteDe(etape.querySelector('h2')))).toEqual([
      'À la fin, vous saurez',
      ...hypothesesDe('prompt-developpeurs').map(({ nom }) => enLigne(nom)),
      'À vous de jouer',
      'À vous de refaire',
      'Bilan',
    ]);
  });

  it('formation à cas réel → Départ, Atelier, Le cas réel, Comprendre, À refaire, Bilan', async () => {
    const { etapes } = await etapesMontees('automatiser-avec-ia');

    expect(etapes().map((etape) => texteDe(etape.querySelector('h2')))).toEqual([
      'À la fin, vous saurez',
      'À vous de jouer',
      'Le cas réel',
      'Pourquoi ça marche',
      'À vous de refaire',
      'Bilan',
    ]);
  });

  it('arrivée sans adresse d’étape → Départ, ce qu’on saura faire et « Commencer »', async () => {
    const montees = await etapesMontees('prompt-grand-public');

    expect(textes(montees.etape(), 'li')).toEqual(
      CONTENUS['prompt-grand-public'].promesses.map(enLigne),
    );
    expect(montees.liens()).toEqual(['Commencer']);
  });

  for (const slug of ['prompt-grand-public', 'automatiser-avec-ia'] as const) {
    it(`${slug}, servie sans script → toutes les étapes lisibles, sans solution d’hypothèse`, async () => {
      const montees = await etapesMontees(slug, '/', 'server');
      const servie = texteDe(montees.page);

      expect(montees.affichees().length).toBe(TOTAUX[slug]);
      expect(montees.page.querySelector('[data-etape] .hypothese__resultat')).toBeNull();
      for (const { lecon } of CONTENUS[slug].hypotheses ?? []) {
        expect(servie).not.toContain(enLigne(lecon));
      }
    });
  }

  it('étape 3 affichée → la situation de l’étape 4 reste cachée', async () => {
    const montees = await etapesMontees('prompt-grand-public', '/#etape-3');
    const [, montree, suivante] = hypothesesDe('prompt-grand-public');

    expect(montees.affichees()).toEqual([3]);
    expect(texteDe(montees.etape())).toContain(enLigne(montree.situation));
    expect(texteDe(montees.etape())).not.toContain(enLigne(suivante.situation));
  });

  for (const adresse of ['/', '/#main-content', '/#sources', '/#etape-99']) {
    it(`réponse d’atelier écrite avant le script, adresse « ${adresse} » → étape Atelier affichée, texte présent, adresse à jour`, async () => {
      saisieDejaPresente('textarea', REPONSE_VALIDE);
      const montees = await etapesMontees('automatiser-avec-ia', adresse);

      expect(montees.affichees()).toEqual([2]);
      expect(montees.etape().querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
      expect(montees.adresse()).toMatch(/#etape-2$/);
    });
  }

  it('atelier déjà rempli, adresse « #etape-4 » → l’étape 4 demandée, texte gardé', async () => {
    saisieDejaPresente('textarea', REPONSE_VALIDE);
    const montees = await etapesMontees('automatiser-avec-ia', '/#etape-4');

    expect(montees.affichees()).toEqual([4]);
    expect(montees.page.querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
  });

  it('étape « À refaire » avant toute correction → la phrase d’attente et un lien vers l’atelier', async () => {
    const montees = await etapesMontees('automatiser-avec-ia', '/#etape-5');

    expect(texteDe(montees.etape())).toContain(
      'Il s’ouvre une fois votre première réponse corrigée.',
    );

    await montees.suivre('Aller à l’atelier');

    expect(montees.affichees()).toEqual([2]);
  });

  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug}, bilan sans réponse → les études restent repliées`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${TOTAUX[slug]}`);
      const sources = montees.etape().querySelector<HTMLDetailsElement>('details.sources');

      expect(sources?.open).toBeFalse();
      expect(sources?.querySelectorAll('.source').length).toBeGreaterThan(0);
    });
  }
});
