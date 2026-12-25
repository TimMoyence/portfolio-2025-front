import { Location } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { readInputValue } from '../../../shared/utils/dom-event.utils';
import { reprendreLaSaisieDejaPresente } from '../../../shared/utils/saisie/reprise-de-la-saisie';
import {
  type FamilleDeFormation,
  LIENS_DE_LA_FAMILLE,
} from '../../../core/config/formations/familles-de-formation';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../core/config/formations/formations-en-ligne';
import { CONTENUS } from '../en-ligne/contenus/contenus';
import { etapesDe, fragmentDeLEtape } from '../en-ligne/etapes/etapes';
import { relireAuRetourDuLecteur } from '../en-ligne/reprise/au-retour-du-lecteur';
import { cleDuProgres, lireLeProgres } from '../en-ligne/reprise/progres';
import { SchemaDeCarteComponent } from './carte/schema-de-carte.component';
import { SCHEMAS_DES_CARTES } from './carte/schemas-des-cartes';
import { FORMATIONS, PARCOURS, type FormationCard, type Parcours } from './formations-list.data';

interface ActionDeCarte {
  readonly libelle: string;
  readonly fragment?: string;
}

const COMMENCER: ActionDeCarte = {
  libelle: $localize`:@@formations-list.commencer:Commencer`,
};

function actionGardee(slug: SlugDeFormation): ActionDeCarte {
  const contenu = CONTENUS[slug];
  const { etape } = lireLeProgres({ slug, contenu, passe: 1 });
  if (etape === 1) {
    return COMMENCER;
  }
  return {
    libelle:
      etape === etapesDe(contenu).length
        ? $localize`:@@reprise.bilan:Revoir mon bilan`
        : $localize`:@@formations-list.reprendre:Reprendre`,
    fragment: fragmentDeLEtape(etape),
  };
}

const SLUGS = FORMATIONS_EN_LIGNE.map(({ slug }) => slug);
const CLES = SLUGS.map(cleDuProgres);
const PREMIERES = FORMATIONS_EN_LIGNE.filter(
  ({ public: lecteurs }, rang) =>
    FORMATIONS_EN_LIGNE.findIndex((candidate) => candidate.public === lecteurs) === rang,
).map(({ slug }) => slug);

const formeCherchable = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const textesCherchables = (carte: FormationCard): readonly string[] =>
  [
    carte.badge,
    carte.title,
    carte.description,
    carte.price,
    ...carte.meta.map(({ value }) => value),
    ...(carte.slug ? SCHEMAS_DES_CARTES[carte.slug].map(({ nom }) => nom) : []),
  ].map(formeCherchable);

const CHERCHABLES = FORMATIONS.map((carte) => ({ carte, textes: textesCherchables(carte) }));

const TETES: Readonly<
  Record<FamilleDeFormation | 'toutes', { readonly titre: string; readonly phrase: string }>
> = {
  toutes: {
    titre: $localize`:@@formations.titre:Formations`,
    phrase: $localize`:@@formations.phrase:Des formations gratuites, rangées par public, et les cours interactifs du BTS CG et du Bachelor, à suivre en séance.`,
  },
  digitale: {
    titre: $localize`:@@formations.digitale.titre:Formation digitale`,
    phrase: $localize`:@@formations.digitale.phrase:Des formations gratuites pour trois publics\u00a0: grand public, décideurs et développeurs. Chacune contient un atelier corrigé.`,
  },
  cours: {
    titre: $localize`:@@formations.cours.titre:Formation cours`,
    phrase: $localize`:@@formations.cours.phrase:Les cours interactifs du BTS CG et du Bachelor, à suivre en séance avec votre formateur.`,
  },
};

@Component({
  selector: 'app-formations-list',
  standalone: true,
  imports: [RouterLink, SchemaDeCarteComponent],
  templateUrl: './formations-list.component.html',
  styleUrl: './formations-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormationsListComponent {
  readonly famille = input<FamilleDeFormation>();

  private readonly router = inject(Router);
  private readonly arrivee = toSignal(
    this.router.events.pipe(
      filter((evenement): evenement is NavigationEnd => evenement instanceof NavigationEnd),
    ),
  );
  private readonly location = inject(Location);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injecteur = inject(Injector);

  protected readonly tete = computed(() => TETES[this.famille() ?? 'toutes']);

  private readonly cherchables = computed(() => {
    const famille = this.famille();
    return famille
      ? CHERCHABLES.filter(({ carte }) => LIENS_DE_LA_FAMILLE[famille].includes(carte.link))
      : CHERCHABLES;
  });

  private readonly parcoursServis = computed(() =>
    PARCOURS.filter(({ id }) => this.cherchables().some(({ carte }) => carte.parcours === id)),
  );

  protected readonly avecPuces = computed(() => this.parcoursServis().length > 1);

  protected readonly recherche = signal('');

  private readonly trouvees = computed(() => {
    const cherche = formeCherchable(this.recherche());
    return this.cherchables()
      .filter(({ textes }) => textes.some((texte) => texte.includes(cherche)))
      .map(({ carte }) => carte);
  });

  protected readonly total = computed(() => this.trouvees().length);

  protected readonly parcours = computed(() =>
    this.parcoursServis().map((parcours) => ({
      ...parcours,
      cartes: this.trouvees().filter((carte) => carte.parcours === parcours.id),
    })),
  );

  protected readonly choisi = linkedSignal<Parcours | null>(() => {
    const arrivee = this.arrivee();
    const demandes = arrivee
      ? this.router.parseUrl(arrivee.urlAfterRedirects).queryParamMap.getAll('public')
      : [];
    const [demande] = demandes.length === 1 ? demandes : [];
    return this.parcoursServis().find(({ id }) => id === demande)?.id ?? null;
  });

  protected readonly sections = computed(() =>
    this.parcours().filter(
      ({ id, cartes }) => cartes.length > 0 && [null, id].includes(this.choisi()),
    ),
  );

  protected readonly affichees = computed(() =>
    this.sections().reduce((somme, { cartes }) => somme + cartes.length, 0),
  );

  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  private readonly actions = signal<ReadonlyMap<SlugDeFormation, ActionDeCarte>>(new Map());

  protected readonly schemas = SCHEMAS_DES_CARTES;

  constructor() {
    reprendreLaSaisieDejaPresente(this.champ, this.recherche);
    relireAuRetourDuLecteur(
      (cle) => CLES.includes(cle),
      () => this.actions.set(new Map(SLUGS.map((slug) => [slug, actionGardee(slug)]))),
    );
  }

  protected actionDe(slug: SlugDeFormation): ActionDeCarte & { readonly ici: boolean } {
    const action = this.actions().get(slug) ?? COMMENCER;
    return { ...action, ici: action === COMMENCER && PREMIERES.includes(slug) };
  }

  protected chercher(evenement: Event): void {
    this.noterLePublic(null);
    this.recherche.set(readInputValue(evenement));
  }

  protected readonly texteCite = computed(() => this.recherche().trim());

  protected choisir(parcours: Parcours | null): void {
    this.noterLePublic(parcours);
    afterNextRender(() => this.montrerLaPremiereSection(), { injector: this.injecteur });
  }

  protected toutAfficher(): void {
    this.noterLePublic(null);
    this.recherche.set('');
    const champ = this.champ().nativeElement;
    champ.value = '';
    champ.focus();
  }

  private noterLePublic(parcours: Parcours | null): void {
    this.choisi.set(parcours);
    const [chemin] = this.location.path().split(/[?#]/u);
    this.location.replaceState(chemin, parcours ? `public=${parcours}` : '');
  }

  private montrerLaPremiereSection(): void {
    const section = this.hote.nativeElement.querySelector<HTMLElement>('.parcours');
    const fenetre = section?.ownerDocument.defaultView;
    if (section && fenetre && section.getBoundingClientRect().top > fenetre.innerHeight / 2) {
      section.scrollIntoView({ block: 'start' });
    }
  }
}
