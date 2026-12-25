import { TestBed } from '@angular/core/testing';
import { monterSurPlateforme } from '../../../../testing/environnement/plateforme';
import { hypothesesDe, reponseDe } from '../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../testing/texte/textes-dom';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../en-ligne/contenus/contenus';
import { etapesDe } from '../en-ligne/etapes/etapes';
import {
  cleDuProgres,
  effacerLeProgres,
  garderLeProgres,
  PROGRES_NEUF,
} from '../en-ligne/reprise/progres';
import { FormationsListComponent } from './formations-list.component';

const SLUGS = FORMATIONS_EN_LIGNE.map(({ slug }) => slug);
const PREMIERES = ['prompt-grand-public', 'prompt-decideurs', 'prompt-developpeurs'];

interface CarteLue {
  readonly ici: boolean;
  readonly action: string;
  readonly lien: string | null;
}

async function catalogue(): Promise<HTMLElement> {
  const fixture = monterSurPlateforme(FormationsListComponent, 'browser');
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function carteDe(racine: HTMLElement, slug: string): HTMLElement {
  const carte = racine
    .querySelector(`a[href^="/formations/${slug}"]`)
    ?.closest<HTMLElement>('.formation');
  if (!carte) {
    throw new Error(`carte absente : ${slug}`);
  }
  return carte;
}

const actionDe = (carte: Element): string =>
  texteDe(carte.querySelector('a')).replace('→', '').trim();

const lire = (racine: HTMLElement, slug: SlugDeFormation): CarteLue => {
  const carte = carteDe(racine, slug);
  return {
    ici: texteDe(carte).includes('Commencer ici'),
    action: actionDe(carte),
    lien: carte.querySelector('a')?.getAttribute('href') ?? null,
  };
};

const taille = (element: Element | null): number =>
  element === null ? Number.NaN : Number.parseFloat(getComputedStyle(element).fontSize);

describe('CTG-1 · par où commencer', () => {
  const oublier = (): void => {
    SLUGS.forEach(effacerLeProgres);
  };
  beforeEach(oublier);
  afterEach(oublier);

  it('jamais ouvertes → la première de chaque public porte « Commencer ici », toutes « Commencer »', async () => {
    const racine = await catalogue();

    expect(SLUGS.filter((slug) => lire(racine, slug).ici)).toEqual(
      PREMIERES as readonly SlugDeFormation[],
    );
    expect(SLUGS.map((slug) => lire(racine, slug).action)).toEqual(SLUGS.map(() => 'Commencer'));
  });

  it('étape 4 gardée → « Reprendre » vers l’étape 4, sans « Commencer ici »', async () => {
    garderLeProgres('prompt-decideurs', { ...PROGRES_NEUF, etape: 4 });

    expect(lire(await catalogue(), 'prompt-decideurs')).toEqual({
      ici: false,
      action: 'Reprendre',
      lien: '/formations/prompt-decideurs#etape-4',
    });
  });

  for (const slug of ['prompt-grand-public', 'audit-seo-diy'] as const) {
    it(`${slug}, bilan atteint → « Revoir mon bilan » vers le bilan`, async () => {
      const etape = etapesDe(CONTENUS[slug]).length;
      garderLeProgres(slug, { ...PROGRES_NEUF, etape });

      expect(lire(await catalogue(), slug)).toEqual({
        ici: false,
        action: 'Revoir mon bilan',
        lien: `/formations/${slug}#etape-${etape}`,
      });
    });
  }

  it('Départ seul gardé → encore « Commencer ici » et « Commencer »', async () => {
    garderLeProgres('prompt-grand-public', PROGRES_NEUF);

    expect(lire(await catalogue(), 'prompt-grand-public')).toEqual({
      ici: true,
      action: 'Commencer',
      lien: '/formations/prompt-grand-public',
    });
  });

  it('date de relecture changée → « Commencer », jamais « Reprendre »', async () => {
    localStorage.setItem(
      cleDuProgres('prompt-decideurs'),
      JSON.stringify({ ...PROGRES_NEUF, etape: 4, relueLe: '2020-01-01' }),
    );

    expect(lire(await catalogue(), 'prompt-decideurs').action).toBe('Commencer');
  });

  it('progression effacée dans un autre onglet → l’action redevient « Commencer »', async () => {
    garderLeProgres('prompt-decideurs', { ...PROGRES_NEUF, etape: 4 });
    const fixture = monterSurPlateforme(FormationsListComponent, 'browser');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    expect(lire(racine, 'prompt-decideurs').action).toBe('Reprendre');

    effacerLeProgres('prompt-decideurs');
    window.dispatchEvent(new StorageEvent('storage', { key: cleDuProgres('prompt-decideurs') }));
    TestBed.flushEffects();
    fixture.detectChanges();

    expect(lire(racine, 'prompt-decideurs').action).toBe('Commencer');
  });

  it('cours en séance → « Rejoindre avec un code » ; aucune carte ne dit « Consulter »', async () => {
    const racine = await catalogue();
    const cours = [...racine.querySelectorAll('.formation--live')];

    expect(cours.length).toBeGreaterThan(0);
    expect(new Set(cours.map(actionDe))).toEqual(new Set(['Rejoindre avec un code']));
    expect(texteDe(racine)).not.toContain('Consulter');
  });

  it('prérequis → lire du code, la Search Console, ou aucun', async () => {
    const racine = await catalogue();
    const prerequis = SLUGS.map((slug) =>
      texteDe(
        [...carteDe(racine, slug).querySelectorAll('.f-meta > div')].find((ligne) =>
          texteDe(ligne).startsWith('Prérequis'),
        ) ?? null,
      ).replace(/^Prérequis\s*/, ''),
    );

    expect(prerequis).toEqual(
      FORMATIONS_EN_LIGNE.map(({ slug, public: lecteurs }) => {
        if (slug === 'audit-seo-diy') return 'Avoir accès à la Search Console de son site';
        return lecteurs === 'developpeurs' ? 'Savoir lire du code' : 'Aucun prérequis';
      }),
    );
  });

  it('chaque carte gratuite → la durée, ce qu’on saura faire et son propre schéma dessiné', async () => {
    const racine = await catalogue();
    const schemas = FORMATIONS_EN_LIGNE.map(({ slug, dureeEnMinutes }) => {
      const carte = carteDe(racine, slug);
      expect(texteDe(carte)).withContext(slug).toContain(`${dureeEnMinutes} min`);
      expect(texteDe(carte)).withContext(slug).toContain('Vous saurez');
      expect(carte.querySelectorAll('.formation__schema svg').length)
        .withContext(slug)
        .toBeGreaterThan(0);
      return texteDe(carte.querySelector('.formation__schema'));
    });

    expect(schemas.filter((schema) => schema === '')).toEqual([]);
    expect(new Set(schemas).size).toBe(SLUGS.length);
  });

  it('schéma d’une carte → jamais la bonne réponse d’une hypothèse', async () => {
    const racine = await catalogue();

    for (const slug of SLUGS.filter((candidat) => CONTENUS[candidat].hypotheses)) {
      const schema = textes(carteDe(racine, slug), '.formation__schema li').join(' · ');
      const bonnes = hypothesesDe(slug).flatMap((hypothese) =>
        hypothese.forme === 'curseur'
          ? []
          : hypothese.questions.map(
              ({ options }, rang) => options[reponseDe(hypothese, 'juste')[rang]].nom,
            ),
      );

      expect(schema).withContext(slug).not.toBe('');
      expect(bonnes.filter((bonne) => schema.includes(bonne)))
        .withContext(slug)
        .toEqual([]);
    }
  });

  it('« Gratuit » → jamais plus gros que l’action', async () => {
    const racine = await catalogue();

    for (const carte of racine.querySelectorAll('.formation')) {
      expect(taille(carte.querySelector('.price')))
        .withContext(texteDe(carte.querySelector('h3')))
        .toBeLessThanOrEqual(taille(carte.querySelector('a')));
    }
  });
});
