import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { EcranContent } from '../../../../../../cours/content/types';
import { ecransPublicsDe } from '../../../../../../testing/fixtures/instantane-de-cours';
import { INSTANTANES_DES_COURS_SERVIS } from '../../../../../../testing/fixtures/instantanes-des-cours';
import { poserLesEntrees } from '../../../../../../testing/page/montage-page';
import { jouerLesGraphiquesJusquAuBout } from '../../../../../../testing/rendu/graphique-monte';
import { setupTestBed } from '../../../../../../testing/setup-test-bed';
import { rendreALaLargeur, uneImage } from '../../../../../../testing/texte/deux-images';
import { textes } from '../../../../../../testing/texte/textes-dom';
import { textesTropPetits } from '../../../../../../testing/texte/textes-trop-petits';
import { presentationDe } from '../../../visual/presentation-v2';
import { SlideVisualComponent } from '../../../visual/slide-visual.component';
import { SlideChartComponent } from '../slide-chart/slide-chart.component';
import { SlideEffectifsComponent } from './slide-effectifs.component';

const TAILLE_LISIBLE_PX = 14;
const COLONNE_DU_TELEPHONE_PX = 375 - 2 * 16;
const NOMS_QUI_TIENNENT_AU_TELEPHONE = 6;
const POINTS = '[data-testid="slide-effectifs-point"]';
const RENDUS_DESSINES: ReadonlySet<string> = new Set([
  'chart',
  'effectifs',
  'boxplot',
  'scatter',
  'courbe',
  'arbre',
]);

const SALLE = {
  title: 'La part d’une part : 24 sur 200',
  groups: [
    { label: 'Moins de 18 ans', size: 60, marked: { label: 'Place gratuite', size: 24 } },
    { label: '18 ans et plus', size: 140 },
  ],
  total: 200,
  reading: '40 % des 60 jeunes, soit 24 places gratuites.',
  description: 'Deux cents points, un par spectateur, en deux groupes.',
};

const ANNUITE = {
  title: 'Les intérêts d’abord, le reste rembourse',
  labels: ['Année 1', 'Année 2', 'Année 3'],
  series: [
    { label: 'Intérêts', values: [500, 341.4, 174.86], tone: 'gold' },
    { label: 'Capital remboursé', values: [3172.09, 3330.69, 3497.23], tone: 'teal' },
  ],
  kind: 'stacked',
  unit: '€',
  description: 'Trois barres empilées de même hauteur, 3 672,09 €.',
};

const CREDIT = {
  ...ANNUITE,
  labels: ['Emprunté', 'Remboursé'],
  series: [
    { label: 'Capital', values: [10000, 10000], tone: 'teal' },
    { label: 'Coût du crédit', values: [0, 1016.27], tone: 'gold' },
  ],
};

async function auTelephone<T>(
  composant: Type<T>,
  entrees: Readonly<Record<string, unknown>>,
): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(composant);
  const page = fixture.nativeElement as HTMLElement;
  page.style.cssText = 'display:block;container:toile-compacte / inline-size;';
  poserLesEntrees(fixture, entrees);
  await rendreALaLargeur(fixture, `${COLONNE_DU_TELEPHONE_PX}px`);
  return fixture;
}

function racineDe(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function ouvrirLesTableaux(racine: HTMLElement): void {
  for (const detail of racine.querySelectorAll('details')) {
    detail.open = true;
  }
}

function glissements(racine: HTMLElement): readonly string[] {
  return [racine, ...racine.querySelectorAll<HTMLElement>('*')]
    .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
    .map((element) => `${element.className} ${element.scrollWidth} > ${element.clientWidth}`);
}

function hauteurs(racine: HTMLElement, selecteur: string): readonly number[] {
  return Array.from(
    racine.querySelectorAll(selecteur),
    (element) => element.getBoundingClientRect().height,
  );
}

function nomsPerdus(racine: HTMLElement): readonly string[] {
  const moyen = racine
    .querySelector('[data-testid="slide-scatter-moyen"]')
    ?.getBoundingClientRect();
  const noms = Array.from(racine.querySelectorAll('.slide-scatter__point-label'));
  const doiventTenir = noms.length <= NOMS_QUI_TIENNENT_AU_TELEPHONE;
  return noms.flatMap((nom) => {
    const cadre = nom.getBoundingClientRect();
    const surLAxe =
      cadre.left <
      (racine.querySelector('.slide-scatter__area')?.getBoundingClientRect().left ?? 0);
    const sousLeMoyen =
      moyen !== undefined &&
      cadre.left < moyen.right &&
      cadre.right > moyen.left &&
      cadre.top < moyen.bottom &&
      cadre.bottom > moyen.top;
    const style = getComputedStyle(nom);
    return [
      ...(style.visibility === 'visible' || !doiventTenir ? [] : [`${nom.textContent} caché`]),
      ...(surLAxe ? [`${nom.textContent} sur l’axe`] : []),
      ...(sousLeMoyen ? [`${nom.textContent} sous le point moyen`] : []),
      ...(style.backgroundColor === 'rgba(0, 0, 0, 0)' ? [`${nom.textContent} barré`] : []),
    ];
  });
}

function defautsDesCourbes(racine: HTMLElement): readonly string[] {
  const visibles = (selecteur: string): readonly HTMLElement[] =>
    Array.from(racine.querySelectorAll<HTMLElement>(selecteur)).filter((element) =>
      element.checkVisibility({ visibilityProperty: true }),
    );
  const base = racine.querySelector('.slide-chart__base')?.getBoundingClientRect();
  const noms = visibles('.slide-chart__legend li').map((nom) => nom.textContent?.trim());
  const attendus = Array.from(racine.querySelectorAll('.slide-chart__serie-label'), (nom) =>
    nom.textContent?.trim(),
  );
  return [
    ...attendus.filter((nom) => !noms.includes(nom)).map((nom) => `${nom} absent de la légende`),
    ...visibles('.slide-chart__serie-label').map((nom) => `${nom.textContent} écrit deux fois`),
    ...visibles('.slide-chart__point-value')
      .filter((valeur) => {
        const cadre = valeur.getBoundingClientRect();
        return base !== undefined && cadre.bottom > base.top && cadre.top < base.bottom;
      })
      .map((valeur) => `${valeur.textContent} sur la ligne de base`),
  ];
}

async function fautesAuTelephone(
  slides: readonly EcranContent[],
  fautesDe: (racine: HTMLElement) => readonly string[],
): Promise<readonly string[]> {
  const fautes: string[] = [];
  for (const slide of slides) {
    const fixture = await auTelephone(SlideVisualComponent, { slide });
    await uneImage();
    fixture.detectChanges();
    fautes.push(...fautesDe(racineDe(fixture)).map((faute) => `${slide.id} ${faute}`));
    fixture.destroy();
  }
  return fautes;
}

describe('DES-1 · le dessin compte juste', () => {
  beforeEach(() => {
    setupTestBed({
      http: false,
      imports: [SlideEffectifsComponent, SlideChartComponent, SlideVisualComponent],
    });
  });
  jouerLesGraphiquesJusquAuBout();

  it('effectifs 200, 60, 24 : 200 points, 60 colorés, 24 marqués', async () => {
    const racine = racineDe(await auTelephone(SlideEffectifsComponent, SALLE));

    expect(racine.querySelectorAll(POINTS)).toHaveSize(200);
    expect(racine.querySelectorAll(`${POINTS}.est-colore`)).toHaveSize(60);
    expect(racine.querySelectorAll(`${POINTS}.est-marque`)).toHaveSize(24);
    expect(racine.querySelectorAll(`${POINTS}.est-marque:not(.est-colore)`)).toHaveSize(0);
  });

  it('un point marqué est plein, un autre est creux : la couleur ne porte jamais seule la différence', async () => {
    const racine = racineDe(await auTelephone(SlideEffectifsComponent, SALLE));
    const fonds = (selecteur: string): readonly string[] => [
      ...new Set(
        Array.from(
          racine.querySelectorAll(selecteur),
          (point) => getComputedStyle(point).backgroundColor,
        ),
      ),
    ];

    expect(fonds(`${POINTS}.est-marque`)).toHaveSize(1);
    expect(fonds(`${POINTS}.est-marque`)).not.toEqual(['rgba(0, 0, 0, 0)']);
    expect(fonds(`${POINTS}:not(.est-marque)`)).toEqual(['rgba(0, 0, 0, 0)']);
    expect(textes(racine, '[data-testid="slide-effectifs-groupe"]')).toEqual([
      'Moins de 18 ans\u00a0: 60',
      '18 ans et plus\u00a0: 140',
    ]);
    expect(textes(racine, '[data-testid="slide-effectifs-marques"]')).toEqual([
      'Place gratuite\u00a0: 24',
    ]);
  });

  it('écrit le total des points dessinés, sa description et ses valeurs en tableau', async () => {
    const racine = racineDe(await auTelephone(SlideEffectifsComponent, SALLE));
    const figure = racine.querySelector('[role="img"]');
    const description = racine.querySelector(`#${figure?.getAttribute('aria-describedby')}`);

    expect(textes(racine, '[data-testid="slide-effectifs-total"]')).toEqual(['Total\u00a0: 200']);
    expect(figure?.getAttribute('aria-label')).toBe(SALLE.title);
    expect(description?.textContent?.trim()).toBe(SALLE.description);
    expect(textes(racine, 'tbody th, tbody td')).toEqual([
      'Moins de 18 ans',
      '60',
      'Place gratuite\u00a0: 24',
      '18 ans et plus',
      '140',
      '—',
    ]);
  });

  it('annuité : trois barres de même hauteur, chaque part à sa proportion', async () => {
    const racine = racineDe(await auTelephone(SlideChartComponent, ANNUITE));
    const barres = hauteurs(racine, '[data-testid="slide-chart-pile"]');
    const parts = hauteurs(racine, '[data-testid="slide-chart-part"]');

    expect(barres).toHaveSize(3);
    expect(Math.min(...barres)).toBeGreaterThan(150);
    expect(Math.max(...barres) - Math.min(...barres)).toBeLessThan(1);
    expect(parts).toHaveSize(6);
    expect((parts[0] ?? 0) / (barres[0] ?? 1)).toBeCloseTo(3172.09 / 3672.09, 2);
    expect((parts[5] ?? 0) / (barres[2] ?? 1)).toBeCloseTo(174.86 / 3672.09, 2);
  });

  it('chaque barre empilée écrit son total et ses parts, avec le marqueur de la légende', async () => {
    const racine = racineDe(await auTelephone(SlideChartComponent, ANNUITE));
    const marqueursDe = (selecteur: string): readonly (string | undefined)[] =>
      Array.from(
        racine.querySelectorAll<HTMLElement>(`${selecteur} [data-marqueur]`),
        (marqueur) => marqueur.dataset['marqueur'],
      );

    expect(textes(racine, '[data-testid="slide-chart-total"]')).toEqual([
      '3\u202f672,09',
      '3\u202f672,09',
      '3\u202f672,09',
    ]);
    expect(textes(racine, '[data-testid="slide-chart-valeur-de-part"]')).toEqual([
      '3\u202f172,09',
      '500',
      '3\u202f330,69',
      '341,4',
      '3\u202f497,23',
      '174,86',
    ]);
    expect(marqueursDe('.slide-chart__legend')).toEqual(['rond', 'carre']);
    expect(marqueursDe('[data-testid="slide-chart-colonne"]:first-child')).toEqual([
      'carre',
      'rond',
    ]);
  });

  it('une part nulle ne se dessine pas et ne s écrit pas', async () => {
    const racine = racineDe(await auTelephone(SlideChartComponent, CREDIT));

    expect(racine.querySelectorAll('[data-testid="slide-chart-part"]')).toHaveSize(3);
    expect(textes(racine, '[data-testid="slide-chart-valeur-de-part"]')).toEqual([
      '10\u202f000',
      '1\u202f016,27',
      '10\u202f000',
    ]);
  });

  it('les barres empilées partent toutes de la même ligne, même quand l une a moins de parts', async () => {
    const fixture = await auTelephone(SlideChartComponent, CREDIT);
    const racine = racineDe(fixture);
    racine.style.cssText += 'container:toile-compacte / size;height:900px;';
    await uneImage();
    const pieds = Array.from(
      racine.querySelectorAll('[data-testid="slide-chart-pile"]'),
      (pile) => pile.getBoundingClientRect().bottom,
    );

    expect(pieds).toHaveSize(2);
    expect(pieds[0]).toBeCloseTo(pieds[1] ?? 0, 1);
  });

  it('la légende suit le tracé, avant la lecture et les données', async () => {
    const racine = racineDe(await auTelephone(SlideChartComponent, CREDIT));
    const legende = racine.querySelector('.slide-chart__legend')?.getBoundingClientRect();
    const lecture = racine.querySelector('details')?.getBoundingClientRect();

    expect(legende?.bottom).toBeLessThanOrEqual(lecture?.top ?? 0);
  });

  for (const [nom, composant, entrees, dessin] of [
    ['effectifs', SlideEffectifsComponent, SALLE, POINTS],
    ['barres empilées', SlideChartComponent, ANNUITE, '[data-testid="slide-chart-pile"]'],
  ] as const) {
    it(`${nom} : tout tient dans un téléphone de 375, sans glisser`, async () => {
      const racine = racineDe(await auTelephone<unknown>(composant, entrees));

      expect(racine.querySelector(dessin)).not.toBeNull();
      ouvrirLesTableaux(racine);
      expect(glissements(racine)).toEqual([]);
    });
  }

  for (const [code, instantane] of INSTANTANES_DES_COURS_SERVIS) {
    const dessins = ecransPublicsDe(instantane).filter((ecran) =>
      RENDUS_DESSINES.has(presentationDe(ecran)?.renderer ?? ''),
    );
    const nuages = dessins.filter((ecran) => presentationDe(ecran)?.renderer === 'scatter');
    const courbes = dessins.filter((ecran) => {
      const presentation = presentationDe(ecran);
      return presentation?.renderer === 'chart' && presentation.props['kind'] === 'line';
    });
    if (courbes.length > 0) {
      it(`${code} : au téléphone, la légende nomme chaque courbe et aucune valeur ne touche la ligne de base`, async () => {
        expect(await fautesAuTelephone(courbes, defautsDesCourbes)).toEqual([]);
      });
    }
    if (nuages.length > 0) {
      it(`${code} : au téléphone, chaque nom de point se lit hors du point moyen et de la droite, tous écrits jusqu à ${NOMS_QUI_TIENNENT_AU_TELEPHONE}`, async () => {
        expect(await fautesAuTelephone(nuages, nomsPerdus)).toEqual([]);
      });
    }
    if (dessins.length > 0) {
      it(`${code} : aucun texte d un dessin servi sous ${TAILLE_LISIBLE_PX} pixels au téléphone`, async () => {
        const petits: string[] = [];
        for (const slide of dessins) {
          const fixture = await auTelephone(SlideVisualComponent, { slide });
          const racine = racineDe(fixture);
          expect(racine.querySelector('figure')).withContext(slide.id).not.toBeNull();
          ouvrirLesTableaux(racine);
          petits.push(
            ...textesTropPetits(racine, TAILLE_LISIBLE_PX).map((texte) => `${slide.id} ${texte}`),
          );
          fixture.destroy();
        }
        expect(petits).toEqual([]);
      });
    }
  }
});
