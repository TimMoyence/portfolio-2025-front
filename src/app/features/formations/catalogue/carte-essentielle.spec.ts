import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  carteDuLien,
  catalogueMonte,
  liensAffiches,
  saisir,
  SECTIONS_DES_COURS,
} from '../../../../testing/dom/catalogue/catalogue-des-formations';
import { montagePage } from '../../../../testing/page/montage-page';
import { texteDe, textes } from '../../../../testing/texte/textes-dom';
import {
  cheminDeLaFormation,
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../en-ligne/contenus/contenus';
import { TITRES } from '../en-ligne/contenus/titres';
import { etapesDe } from '../en-ligne/etapes/etapes';
import {
  cleDuProgres,
  effacerLeProgres,
  garderLeProgres,
  PROGRES_NEUF,
} from '../en-ligne/reprise/progres';
import { FormationsListComponent } from './formations-list.component';

const SLUGS = FORMATIONS_EN_LIGNE.map(({ slug }) => slug);
const LIRE_DU_CODE = 'Savoir lire du code';
const PREREQUIS: Partial<Record<SlugDeFormation, string>> = {
  'audit-seo-diy': 'Avoir accès à la Search Console de son site',
  'prompt-developpeurs': LIRE_DU_CODE,
  'prouver-son-code-avec-une-ia': LIRE_DU_CODE,
  'ia-contredit-ia-developpeurs': LIRE_DU_CODE,
};
const SURPLUS =
  /Commencer ici|Gratuit|Aucun prérequis|Format|ChatGPT|Claude|Copilot|Mistral|Gemini/iu;

const sansEspace = (texte: string): string => texte.replaceAll(' ', '');

const carteDe = (racine: HTMLElement, slug: SlugDeFormation): HTMLElement =>
  carteDuLien(racine, cheminDeLaFormation(slug));

const actionDe = (racine: HTMLElement, slug: SlugDeFormation): readonly (string | null)[] => {
  const lien = carteDe(racine, slug).querySelector('a');
  return [texteDe(lien), lien?.getAttribute('href') ?? null];
};

const oublier = (): void => {
  SLUGS.forEach(effacerLeProgres);
};

describe('ESS-1 · une carte, quatre informations', () => {
  beforeEach(oublier);
  afterEach(oublier);

  for (const { slug, dureeEnMinutes } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → titre, une phrase, durée, action, et son prérequis s’il bloque`, async () => {
      const carte = carteDe(await catalogueMonte(), slug);
      const [titre, phrase, reperes, action, ...reste] = textes(carte, 'h3, p, a');

      expect(titre).toBe(TITRES[slug]);
      expect(phrase).toMatch(/^Vous saurez [^.!?]+\.$/u);
      expect(reperes).toBe([`${dureeEnMinutes} min`, PREREQUIS[slug]].filter(Boolean).join(' '));
      expect(action).toBe('Commencer');
      expect(reste).toEqual([]);
      expect(sansEspace(texteDe(carte))).toBe(sansEspace(titre + phrase + reperes + action));
      expect(texteDe(carte)).not.toMatch(SURPLUS);
      expect(carte.querySelectorAll('svg, img, .badge').length).toBe(0);
    });
  }

  it('étape 4 gardée → « Reprendre » vers l’étape 4', async () => {
    garderLeProgres('prompt-decideurs', { ...PROGRES_NEUF, etape: 4 });

    expect(actionDe(await catalogueMonte(), 'prompt-decideurs')).toEqual([
      'Reprendre',
      '/formations/prompt-decideurs#etape-4',
    ]);
  });

  for (const slug of ['prompt-grand-public', 'audit-seo-diy'] as const) {
    it(`${slug}, bilan atteint → « Revoir mon bilan » vers la dernière étape`, async () => {
      const etape = etapesDe(CONTENUS[slug]).length;
      garderLeProgres(slug, { ...PROGRES_NEUF, etape });

      expect(actionDe(await catalogueMonte(), slug)).toEqual([
        'Revoir mon bilan',
        `/formations/${slug}#etape-${etape}`,
      ]);
    });
  }

  it('Départ seul gardé → « Commencer »', async () => {
    garderLeProgres('prompt-grand-public', PROGRES_NEUF);

    expect(actionDe(await catalogueMonte(), 'prompt-grand-public')).toEqual([
      'Commencer',
      '/formations/prompt-grand-public',
    ]);
  });

  it('date de relecture changée → « Commencer », jamais « Reprendre »', async () => {
    localStorage.setItem(
      cleDuProgres('prompt-decideurs'),
      JSON.stringify({ ...PROGRES_NEUF, etape: 4, relueLe: '2020-01-01' }),
    );

    expect(actionDe(await catalogueMonte(), 'prompt-decideurs')[0]).toBe('Commencer');
  });

  it('progression effacée dans un autre onglet → l’action redevient « Commencer »', async () => {
    garderLeProgres('prompt-decideurs', { ...PROGRES_NEUF, etape: 4 });
    const racine = await catalogueMonte();
    expect(actionDe(racine, 'prompt-decideurs')[0]).toBe('Reprendre');

    effacerLeProgres('prompt-decideurs');
    window.dispatchEvent(new StorageEvent('storage', { key: cleDuProgres('prompt-decideurs') }));
    TestBed.flushEffects();
    TestBed.inject(ApplicationRef).tick();

    expect(actionDe(racine, 'prompt-decideurs')[0]).toBe('Commencer');
  });
});

describe('ESS-1 · la recherche suit ce qui s’affiche', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => page().nativeElement as HTMLElement;
  const trouvees = (cherche: string): readonly string[] => {
    saisir(page(), cherche);
    return liensAffiches(racine());
  };

  for (const cherche of ['gratuit', 'ChatGPT', 'Aucun prérequis', 'Hypothèses + atelier corrigé']) {
    it(`« ${cherche} », que plus aucune carte n’écrit → aucune formation`, () => {
      expect(trouvees(cherche)).toEqual([]);
      expect(texteDe(racine())).toContain('Aucune formation ne correspond à');
    });
  }

  for (const cherche of ['référencement', 'seo']) {
    it(`« ${cherche} » → la formation sur la Search Console, seule`, () => {
      expect(trouvees(cherche)).toEqual([cheminDeLaFormation('audit-seo-diy')]);
    });
  }

  it('« BTS CG », écrit sur les titres de section → les cours, tous et eux seuls', () => {
    expect(trouvees('BTS CG')).toEqual(SECTIONS_DES_COURS.flatMap(([, liens]) => liens));
  });

  it('« l’ia » → les deux formations qui l’écrivent', () => {
    expect(trouvees('l’ia')).toEqual([
      cheminDeLaFormation('ia-contredit-ia-decideurs'),
      cheminDeLaFormation('ia-contredit-ia-developpeurs'),
    ]);
  });

  it('un prérequis et une durée se cherchent aussi', () => {
    expect(trouvees('lire du code').length).toBe(3);
    expect(trouvees('20 min')).toEqual(
      jasmine.arrayWithExactContents(
        FORMATIONS_EN_LIGNE.filter(({ dureeEnMinutes }) => dureeEnMinutes === 20).map(({ slug }) =>
          cheminDeLaFormation(slug),
        ),
      ),
    );
  });
});
