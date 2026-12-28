import { saisieDejaPresente } from '../../../../../testing/dom/saisie-deja-presente';
import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { etapesMontees } from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../contenus/contenus';
import { FORMATIONS_A_ETUDES } from '../../../../../testing/formations/formations-a-etudes';

const TOTAUX: Readonly<Record<SlugDeFormation, number>> = {
  'prompt-grand-public': 9,
  'prompt-decideurs': 9,
  'prompt-developpeurs': 8,
  'ia-contredit-ia-decideurs': 8,
  'ia-contredit-ia-developpeurs': 8,
  'automatiser-avec-ia': 8,
  'audit-seo-diy': 8,
  'prouver-son-code-avec-une-ia': 8,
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

  it('formation à hypothèses → Départ, chaque hypothèse, Atelier, Bilan', async () => {
    const { etapes } = await etapesMontees('prompt-developpeurs');

    expect(etapes().map((etape) => texteDe(etape.querySelector('h2')))).toEqual([
      'À la fin, vous saurez',
      ...hypothesesDe('prompt-developpeurs').map(({ nom }) => enLigne(nom)),
      'À vous de jouer',
      'Bilan',
    ]);
  });

  it('formation à cas réel → Départ, chaque hypothèse, Atelier, Le cas réel, Comprendre, Bilan', async () => {
    const { etapes } = await etapesMontees('automatiser-avec-ia');

    expect(etapes().map((etape) => texteDe(etape.querySelector('h2')))).toEqual([
      'À la fin, vous saurez',
      ...hypothesesDe('automatiser-avec-ia').map(({ nom }) => enLigne(nom)),
      'À vous de jouer',
      'Le cas réel',
      'Pourquoi ça marche',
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
      for (const { lecon } of CONTENUS[slug].hypotheses) {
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

      expect(montees.affichees()).toEqual([5]);
      expect(montees.etape().querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
      expect(montees.adresse()).toMatch(/#etape-5$/);
    });
  }

  it('atelier déjà rempli, adresse « #etape-4 » → l’étape 4 demandée, texte gardé', async () => {
    saisieDejaPresente('textarea', REPONSE_VALIDE);
    const montees = await etapesMontees('automatiser-avec-ia', '/#etape-4');

    expect(montees.affichees()).toEqual([4]);
    expect(montees.page.querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
  });

  for (const slug of FORMATIONS_A_ETUDES) {
    it(`${slug}, bilan sans réponse → les études restent repliées`, async () => {
      const montees = await etapesMontees(slug, `/#etape-${TOTAUX[slug]}`);
      const sources = montees.etape().querySelector<HTMLDetailsElement>('details.sources');

      expect(sources?.open).toBeFalse();
      expect(sources?.querySelectorAll('.source').length).toBeGreaterThan(0);
    });
  }
});
