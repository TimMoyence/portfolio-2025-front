import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AtlasComponent } from './atlas.component';
import { ChoixDeLaVueComponent } from './choix-de-la-vue.component';
import { VueDesRealisations } from './vue-des-realisations';

const CLE = 'fp.vue-des-realisations';

const monter = async (retenue: string | null, cielDessine: boolean | undefined) => {
  if (retenue !== null) localStorage.setItem(CLE, retenue);
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const vues = TestBed.inject(VueDesRealisations);
  vues.cielDessine.set(cielDessine);
  const atlas = TestBed.createComponent(AtlasComponent);
  atlas.componentRef.setInput('familles', [
    {
      titre: 'Apps mobiles',
      projets: [
        { slug: 'musaium', titre: 'Musaium', lien: '/projets/musaium', constellation: 'Lyre' },
      ],
    },
  ]);
  const choix = TestBed.createComponent(ChoixDeLaVueComponent);
  const stabiliser = async (): Promise<void> => {
    await atlas.whenStable();
    await choix.whenStable();
    atlas.detectChanges();
    choix.detectChanges();
  };
  atlas.detectChanges();
  choix.detectChanges();
  await stabiliser();
  return {
    vues,
    stabiliser,
    atlas: atlas.nativeElement as HTMLElement,
    choix: choix.nativeElement as HTMLElement,
  };
};

const vueDe = (atlas: HTMLElement): string | undefined =>
  atlas.querySelector<HTMLElement>('nav')?.dataset['vue'];

const pressesDe = (choix: HTMLElement): readonly (string | null)[] =>
  [...choix.querySelectorAll('button')].map((bouton) => bouton.getAttribute('aria-pressed'));

describe('Atlas des réalisations', () => {
  beforeEach(() => localStorage.removeItem(CLE));
  afterEach(() => localStorage.removeItem(CLE));

  for (const retenue of [null, '{', '"planisphère"', '12', '"ciel"']) {
    it(`valeur retenue ${retenue} : le ciel`, async () => {
      const { atlas, choix } = await monter(retenue, true);

      expect(vueDe(atlas)).toBe('ciel');
      expect(pressesDe(choix)).toEqual(['true', 'false']);
    });
  }

  it('moteur du ciel pas encore prêt : l’atlas attend et le choix est caché', async () => {
    const { atlas, choix } = await monter('"liste"', undefined);

    expect(vueDe(atlas)).toBe('attente');
    expect(getComputedStyle(choix).visibility).toBe('hidden');
  });

  it('ciel impossible à dessiner : la liste, sans choix, et la valeur retenue reste', async () => {
    const { atlas, choix } = await monter('"ciel"', false);

    expect(vueDe(atlas)).toBe('liste');
    expect(getComputedStyle(choix).visibility).toBe('hidden');
    expect(localStorage.getItem(CLE)).toBe('"ciel"');
  });

  it('Liste choisie : la vue change et se retient', async () => {
    const { atlas, choix, stabiliser } = await monter(null, true);

    choix.querySelectorAll('button')[1].click();
    await stabiliser();

    expect(vueDe(atlas)).toBe('liste');
    expect(pressesDe(choix)).toEqual(['false', 'true']);
    expect(localStorage.getItem(CLE)).toBe('"liste"');
  });

  it('le lien porte le projet et sa constellation, décrit par l’état de son étoile', async () => {
    const { atlas } = await monter(null, true);
    const lien = atlas.querySelector('a')!;

    expect(lien.getAttribute('href')).toBe('/projets/musaium');
    expect(lien.getAttribute('aria-label')).toBe('Musaium, constellation de la Lyre');
    expect(atlas.querySelector(`#${lien.getAttribute('aria-describedby')}`)?.textContent).toMatch(
      /^Véga, (levée sur|sous l’horizon de) Bordeaux$/,
    );
  });
});
