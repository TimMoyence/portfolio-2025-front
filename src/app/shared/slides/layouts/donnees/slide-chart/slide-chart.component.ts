import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { prefereMouvementReduit } from '../../../../../../cours/runtime/core/ecran/mouvement';
import { DefileurDeTableauComponent } from '../../../defileur-de-tableau/defileur-de-tableau.component';
import { enFrancais } from '../../../../../../cours/runtime/core/texte/typographie';
import { DonneesDeFigureComponent } from '../../../donnees-de-figure/donnees-de-figure.component';
import {
  INTERVALLES_VISES,
  PRECISION,
  arrondir,
  position,
  valeursGraduees,
  type Graduation,
  type Plage,
} from '../../axe-gradue';
import {
  cadreDuTexte,
  cadreDuTrace,
  decale,
  memesElements,
  memesReculs,
  mesurerAChaqueRendu,
  cadreFixe,
  cadresParRang,
  cotesDuPoint,
  ECART_LISIBLE_PX,
  pasQuiDegage,
  reculDansLeTrace,
  reculDe,
  seGenent,
  touchent,
  type Cadre,
} from '../garder-dans-le-trace';
import { BarresEmpileesComponent } from './barres-empilees/barres-empilees.component';
import { marqueurDeSerie, type MarqueurDeSerie } from './marqueur-de-serie';

export interface SlideChartSeries {
  readonly label: string;
  readonly values: readonly number[];
  readonly tone?: 'teal' | 'gold' | 'ink';
}

export type SlideChartKind = 'bars' | 'line' | 'stacked';

interface PointDeTrace {
  readonly cle: string;
  readonly x: number;
  readonly y: number;
  readonly libelle: string;
  readonly dessous: boolean;
  readonly doublon: boolean;
}

interface Trace {
  readonly serie: SlideChartSeries;
  readonly marqueur: MarqueurDeSerie;
  readonly points: readonly PointDeTrace[];
  readonly ligne: string;
  readonly etiquette: { readonly x: number; readonly y: number } | null;
}

interface Barre {
  readonly cle: string;
  readonly serie: SlideChartSeries;
  readonly marqueur: MarqueurDeSerie;
  readonly hauteur: number;
  readonly libelle: string;
}

interface TableauDeValeurs {
  readonly colonnes: readonly string[];
  readonly lignes: readonly {
    readonly libelle: string;
    readonly valeurs: readonly number[];
  }[];
}

interface GroupeDeBarres {
  readonly libelle: string;
  readonly barres: readonly Barre[];
}

const PAS_AUTOMATIQUES = [1, 2, 2.5, 5, 10];
const ECART_DES_ETIQUETTES = 7.5;
const BAS_DE_ZONE = 12;
const PART_VISIBLE_AVANT_DE_JOUER = 0.25;
const FORMES = '.slide-chart__bar, .slide-chart__marqueur--barre, .slide-chart__point';
const VALEURS = '.slide-chart__value, .slide-chart__point-value';
const TEXTES_DU_TRACE = '.slide-chart__tick, .slide-chart__axis-title, .slide-chart__serie-label';
const BASE_DU_TRACE = '.slide-chart__base';
const TRACE = '.slide-chart__plot';

let compteurDeGraphiques = 0;

function prochainIdentifiantDeDescription(): string {
  compteurDeGraphiques += 1;
  return `slide-chart-description-${compteurDeGraphiques}`;
}

function pasAutomatique(brut: number): number {
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const facteur = PAS_AUTOMATIQUES.find((candidat) => candidat * puissance >= brut - PRECISION);
  return (facteur ?? 10) * puissance;
}

function plageAutomatique(valeurs: readonly number[], depuisZero: boolean): Plage {
  if (valeurs.length === 0) {
    return [0, 1];
  }
  const min = depuisZero ? Math.min(0, ...valeurs) : Math.min(...valeurs);
  const max = Math.max(...valeurs, min + 1);
  const pas = pasAutomatique((max - min) / INTERVALLES_VISES);
  return [Math.floor(min / pas + PRECISION) * pas, Math.ceil(max / pas - PRECISION) * pas];
}

function degager(hauteurs: readonly number[], ecart: number): readonly number[] {
  const ordre = hauteurs
    .map((hauteur, rang) => ({ hauteur, rang }))
    .sort((a, b) => a.hauteur - b.hauteur);
  const placees = new Array<number>(hauteurs.length);
  let plancher = -Infinity;
  for (const { hauteur, rang } of ordre) {
    placees[rang] = Math.max(hauteur, plancher);
    plancher = placees[rang] + ecart;
  }
  const debordement = Math.max(0, ...placees) - 100;
  return placees.map((hauteur) => arrondir(debordement > 0 ? hauteur - debordement : hauteur));
}

function valeurSousLePoint(hauteurs: readonly number[], rang: number): boolean {
  const hauteur = hauteurs[rang];
  const autres = hauteurs.filter((autre) => autre !== hauteur);
  const audessus = autres.filter((autre) => autre >= hauteur);
  const audessous = autres.filter((autre) => autre < hauteur);
  if (audessus.length === 0) {
    return false;
  }
  if (audessous.length === 0) {
    return hauteur >= BAS_DE_ZONE;
  }
  return hauteur - Math.max(...audessous) > Math.min(...audessus) - hauteur;
}

function cadreDeLaForme(forme: HTMLElement): Cadre {
  const socle = forme.parentElement?.getBoundingClientRect();
  if (!forme.classList.contains('slide-chart__bar') || socle === undefined) {
    return forme.getBoundingClientRect();
  }
  const hauteur = Number.parseFloat(forme.style.getPropertyValue('--hauteur')) || 0;
  return { ...cadreFixe(socle), top: socle.bottom - (socle.height * hauteur) / 100 };
}

function plusLarge(rendu: HTMLElement, selecteur: string): number {
  return Math.max(
    0,
    ...Array.from(rendu.querySelectorAll<HTMLElement>(selecteur), (texte) => texte.offsetWidth),
  );
}

@Component({
  selector: 'app-slide-chart',
  standalone: true,
  imports: [BarresEmpileesComponent, DefileurDeTableauComponent, DonneesDeFigureComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slide-chart.component.html',
  styleUrl: './slide-chart.component.scss',
})
export class SlideChartComponent {
  readonly title = input.required<string>();
  readonly caption = input<string>('');
  readonly context = input<string>('');
  readonly labels = input.required<readonly string[]>();
  readonly series = input.required<readonly SlideChartSeries[]>();
  readonly formula = input<string>('');
  readonly source = input<string>('');
  readonly unit = input<string>('');
  readonly kind = input<SlideChartKind>('bars');
  readonly axisRanges = input<readonly (readonly [number, number])[]>([]);
  readonly axisLabels = input<readonly [string, string]>(['A', 'B']);
  readonly reading = input<string>('');
  readonly description = input<string>('');

  protected readonly libellePeriode = $localize`:@@slideChartPeriode:Période`;
  protected readonly idDescription = prochainIdentifiantDeDescription();
  protected readonly step = signal(-1);
  protected readonly pasDesAbscisses = signal(1);
  protected readonly pasDesGraduations = signal(1);
  protected readonly pasDesValeurs = signal(1);
  protected readonly largeurDuTrace = signal(0);
  private readonly ecartDesEtiquettes = signal(ECART_DES_ETIQUETTES);
  protected readonly valeursRetournees = signal<ReadonlySet<string>>(new Set(), {
    equal: memesElements,
  });
  protected readonly valeursHorsPlace = signal<ReadonlySet<string>>(new Set(), {
    equal: memesElements,
  });
  protected readonly reculsDesValeurs = signal<ReadonlyMap<string, number>>(new Map(), {
    equal: memesReculs,
  });
  protected readonly reculsDesAbscisses = signal<ReadonlyMap<number, number>>(new Map(), {
    equal: memesReculs,
  });
  protected readonly echelle = computed<Plage>(
    () =>
      this.axisRanges().at(0) ??
      plageAutomatique(
        this.series().flatMap((serie) => serie.values),
        this.kind() === 'bars',
      ),
  );
  protected readonly graduations = computed<readonly Graduation[]>(() =>
    valeursGraduees(this.echelle())
      .map((valeur) => ({
        libelle: this.formatValue(valeur),
        position: position(valeur, this.echelle()),
      }))
      .reverse(),
  );
  protected readonly graduationsDroites = computed<readonly Graduation[]>(() => {
    const plage = this.axisRanges().at(1);
    if (plage === undefined) {
      return [];
    }
    const [min, max] = plage;
    return this.graduations().map(({ position: hauteur }) => ({
      libelle: this.formatValue(arrondir(min + ((max - min) * hauteur) / 100)),
      position: hauteur,
    }));
  });
  protected readonly tableau = computed<TableauDeValeurs>(() => {
    const libelles = this.series().map(({ label }) => label);
    return this.kind() === 'stacked'
      ? {
          colonnes: libelles,
          lignes: this.labels().map((libelle, index) => ({
            libelle,
            valeurs: this.series().map(({ values }) => values[index]),
          })),
        }
      : {
          colonnes: this.labels(),
          lignes: this.series().map(({ label, values }) => ({ libelle: label, valeurs: values })),
        };
  });
  protected readonly groupes = computed<readonly GroupeDeBarres[]>(() =>
    this.labels().map((libelle, index) => ({
      libelle,
      barres: this.series().map((serie, rang) => ({
        cle: `${rang}-${index}`,
        serie,
        marqueur: this.marqueur(rang),
        hauteur: position(serie.values[index] ?? 0, this.axisRanges().at(rang) ?? this.echelle()),
        libelle: this.formatValue(serie.values[index] ?? 0),
      })),
    })),
  );
  protected readonly traces = computed<readonly Trace[]>(() => {
    const hauteursParSerie = this.series().map((serie) =>
      serie.values.map((valeur) => position(valeur, this.echelle())),
    );
    const colonnes = this.labels().map((_, index) =>
      hauteursParSerie.map((hauteurs) => hauteurs[index] ?? 0),
    );
    const finales = degager(
      hauteursParSerie.map((hauteurs) => hauteurs.at(-1) ?? 0),
      this.ecartDesEtiquettes(),
    );
    return this.series().map((serie, rang) => {
      const points = serie.values.map((valeur, index) => ({
        cle: `${rang}-${index}`,
        x: this.abscisse(index),
        y: hauteursParSerie[rang][index],
        libelle: this.formatValue(valeur),
        dessous: valeurSousLePoint(colonnes[index] ?? [], rang),
        doublon: this.series()
          .slice(0, rang)
          .some((autre) => autre.values[index] === valeur),
      }));
      const dernier = points.at(-1);
      return {
        serie,
        marqueur: this.marqueur(rang),
        points,
        ligne: points.map(({ x, y }) => `${x},${arrondir(100 - y)}`).join(' '),
        etiquette: dernier === undefined ? null : { x: dernier.x, y: finales[rang] },
      };
    });
  });
  private readonly hasPlayed = signal(false);

  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private timer: ReturnType<typeof setInterval> | null = null;
  private observer: IntersectionObserver | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stop();
      this.observer?.disconnect();
    });

    afterNextRender(() => this.observeVisibility());
    afterRenderEffect((onCleanup) => {
      this.labels();
      this.series();
      this.kind();
      mesurerAChaqueRendu(
        this.elementRef.nativeElement as HTMLElement,
        () => this.degagerLesLibelles(),
        onCleanup,
        ['.slide-chart__zone'],
      );
    });
  }

  protected ariaLabel(): string {
    const data = this.series()
      .map((serie) => `${serie.label}: ${serie.values.map((v) => this.formatValue(v)).join(' ; ')}`)
      .join('. ');
    return `${this.title()}: ${this.caption()}: ${data}`.trim();
  }

  protected readonly formatValue = enFrancais;

  protected readonly marqueur = marqueurDeSerie;

  protected play(): void {
    this.stop();
    const lastStep = Math.max(0, this.labels().length - 1);
    if (prefereMouvementReduit()) {
      this.step.set(lastStep);
      return;
    }

    this.step.set(0);
    this.timer = setInterval(() => {
      const next = this.step() + 1;
      if (next >= lastStep) {
        this.step.set(lastStep);
        this.stop();
        return;
      }
      this.step.set(next);
    }, 560);
  }

  private degagerLesLibelles(): void {
    const rendu: HTMLElement = this.elementRef.nativeElement;
    const trace = cadreDuTrace(rendu, TRACE);
    const echelle = trace?.echelle ?? 1;
    const reculs = new Map<number, number>();
    const abscisses: Cadre[][] = [];
    for (const texte of rendu.querySelectorAll<HTMLElement>('.slide-chart__labels [data-rang]')) {
      const rang = Number(texte.dataset['rang']);
      const brut = decale(cadreDuTexte(texte), -reculDe(texte), trace);
      const recul = reculDansLeTrace(brut, trace);
      if (recul !== 0) {
        reculs.set(rang, recul);
      }
      abscisses[rang] = [decale(brut, recul, trace)];
    }
    this.reculsDesAbscisses.set(reculs);
    this.pasDesAbscisses.set(pasQuiDegage(abscisses, echelle));
    this.pasDesGraduations.set(
      pasQuiDegage(
        cadresParRang(
          rendu.querySelectorAll<HTMLElement>('.slide-chart__axis--left .slide-chart__tick'),
        ),
        echelle,
      ),
    );
    const formesParAbscisse = this.kind() === 'line' ? 1 : this.series().length;
    this.largeurDuTrace.set(
      this.labels().length * formesParAbscisse * (plusLarge(rendu, VALEURS) + 2 * ECART_LISIBLE_PX),
    );
    const zone = rendu.querySelector('.slide-chart__zone')?.getBoundingClientRect().height ?? 0;
    if (zone > 0) {
      const etiquette = Math.max(
        0,
        ...Array.from(
          rendu.querySelectorAll<HTMLElement>('.slide-chart__serie-label'),
          (texte) => cadreDuTexte(texte).bottom - cadreDuTexte(texte).top,
        ),
      );
      this.ecartDesEtiquettes.set(
        Math.max(
          ECART_DES_ETIQUETTES,
          Math.round(((etiquette + ECART_LISIBLE_PX * echelle) / zone) * 1000) / 10,
        ),
      );
    }
    this.placerLesValeurs(rendu);
  }

  private placerLesValeurs(rendu: HTMLElement): void {
    const formes = Array.from(rendu.querySelectorAll<HTMLElement>(FORMES), (forme) => ({
      cle: forme.dataset['cle'],
      cadre: cadreDeLaForme(forme),
    }));
    const textes = [
      ...Array.from(rendu.querySelectorAll<HTMLElement>(TEXTES_DU_TRACE), cadreDuTexte),
      ...Array.from(rendu.querySelectorAll(BASE_DU_TRACE), (base) => base.getBoundingClientRect()),
    ];
    const points = new Map(
      (this.kind() === 'line' ? this.traces() : []).flatMap((trace) =>
        trace.points.map((point) => [point.cle, point] as const),
      ),
    );
    const trace = cadreDuTrace(rendu, TRACE);
    const echelle = trace?.echelle ?? 1;
    const retournees = new Set<string>();
    const horsPlace = new Set<string>();
    const reculs = new Map<string, number>();
    const colonnes: Cadre[][] = [];
    for (const valeur of rendu.querySelectorAll<HTMLElement>(VALEURS)) {
      const cle = valeur.dataset['cle'] ?? '';
      const rang = Number(valeur.dataset['rang']);
      const point = points.get(cle);
      const enPlace = cotesDuPoint(
        valeur,
        point === undefined ? undefined : formes.find((forme) => forme.cle === cle)?.cadre,
        point?.dessous ?? false,
      ).map((cadre) => decale(cadre, -reculDe(valeur), trace));
      const recul = reculDansLeTrace(enPlace[0], trace);
      if (recul !== 0) {
        reculs.set(cle, recul);
      }
      const cotes = enPlace.map((cadre) => decale(cadre, recul, trace));
      const place = cotes.find(
        (cadre) =>
          formes.every((forme) => forme.cle === cle || !touchent(cadre, forme.cadre, echelle)) &&
          [...textes, ...(colonnes[rang] ?? [])].every(
            (voisin) => !seGenent(cadre, voisin, echelle),
          ),
      );
      if (place === undefined) {
        horsPlace.add(cle);
      } else {
        if (place !== cotes[0]) {
          retournees.add(cle);
        }
        colonnes[rang] = [...(colonnes[rang] ?? []), place];
      }
    }
    this.valeursRetournees.set(retournees);
    this.valeursHorsPlace.set(horsPlace);
    this.reculsDesValeurs.set(reculs);
    this.pasDesValeurs.set(pasQuiDegage(colonnes, echelle));
  }

  private abscisse(index: number): number {
    return arrondir(((index + 0.5) / Math.max(1, this.labels().length)) * 100);
  }

  private observeVisibility(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.hasPlayed.set(true);
      this.play();
      return;
    }

    this.observer = new IntersectionObserver(
      (annonces) => {
        if (annonces.some(({ isIntersecting }) => isIntersecting) && !this.hasPlayed()) {
          this.hasPlayed.set(true);
          this.play();
          this.observer?.disconnect();
        }
      },
      { threshold: PART_VISIBLE_AVANT_DE_JOUER },
    );
    this.observer.observe(this.elementRef.nativeElement);
  }

  private stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
