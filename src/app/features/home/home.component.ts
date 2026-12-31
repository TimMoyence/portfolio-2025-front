import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  LOCALE_ID,
  NgZone,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomCourtServi } from '../../core/seo/site-servi';
import { RecitDuLieu, type RecitEnCours } from '../../shared/components/cadre/lieu/recit-du-lieu';
import { NomDuVisiteur } from '../../shared/offre/nom-du-visiteur';
import { faqDuSite, prixEtDelai } from '../../shared/offre/prix-et-delai';
import {
  AsiliFaqComponent,
  ListeDeProjetsComponent,
  PortraitComponent,
} from '../../shared/sections';
import {
  cheminDeLaFiche,
  projetDeLaListe,
  realisationsDesSlugs,
  variantesDeLaCapture,
} from '../projets/realisations.data';
import { DerniereEditionComponent } from './recit/derniere-edition.component';
import { type Chapitre, opaciteDuTexte, vueAuDefilement } from './recit/defilement-du-recit';
import { ExerciceComponent } from './recit/exercice.component';

const PHRASES_DES_PHARES: Readonly<Record<string, string>> = {
  atlanticbike: $localize`:@@homePhareAtlanticbike:Réserver son vélo au bord du lac, à toute heure.`,
  'maria-naumenko': $localize`:@@homePhareMaria:Deux métiers, trois langues, une seule personne.`,
  'gestion-de-chais': $localize`:@@homePhareChais:Chaque mouvement d’eau-de-vie, suivi lot par lot.`,
  musaium: $localize`:@@homePhareMusaium:On photographie une œuvre. L’app en parle avec vous.`,
};

const SOUS_LA_SURFACE = ['zenfirst-renta', 'ifs-academy', 'portail-eg'];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    AsiliFaqComponent,
    PortraitComponent,
    ListeDeProjetsComponent,
    ExerciceComponent,
    DerniereEditionComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  host: {
    '(click)': 'toucherLaConsigne($event)',
    '[class.en-scene]': "recit.etat() === 'prete'",
    '[class.a-plat]': "recit.etat() === 'plate'",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly locale = inject(LOCALE_ID);

  private readonly nomDuVisiteur = inject(NomDuVisiteur);

  protected readonly recit = inject(RecitDuLieu);

  protected readonly titre = $localize`:Titre de l’accueil@@homeTitre:Le reflet exact de votre métier.`;

  protected readonly phares = realisationsDesSlugs(Object.keys(PHRASES_DES_PHARES)).map(
    (realisation) => ({
      cle: realisation.slug,
      titre: realisation.titre,
      phrase: PHRASES_DES_PHARES[realisation.slug],
      lien: `/${cheminDeLaFiche(realisation.slug)}`,
      image: realisation.image,
      srcset: variantesDeLaCapture(realisation),
      largeur: realisation.largeurDeLaCapture,
      hauteur: realisation.hauteurDeLaCapture,
      imageAlt: realisation.imageAlt,
    }),
  );

  protected readonly suite = realisationsDesSlugs(SOUS_LA_SURFACE).map(projetDeLaListe);

  protected readonly prix = prixEtDelai(this.locale);

  protected readonly diagnostic = nomCourtServi('/growth-audit');

  protected readonly faqTitre = $localize`:@@homeFaqTitre:Vos questions, avant de vous lancer.`;

  protected readonly faq = faqDuSite(this.locale);

  protected readonly nomDExemple = $localize`:Nom d'exemple écrit sur l'eau@@lieuNomDExemple:Votre nom`;

  protected readonly nomSurLEau = signal('');

  private readonly vues = viewChildren<ElementRef<HTMLElement>>('vue');

  private readonly papier = viewChild.required<ElementRef<HTMLElement>>('papier');

  private readonly exercice = viewChild.required(ExerciceComponent);

  private tabulation = false;

  private chapitres: readonly Chapitre[] = [{ debut: 0, fin: 0 }];

  constructor() {
    const zone = inject(NgZone);
    const fin = new AbortController();
    inject(DestroyRef).onDestroy(() => {
      fin.abort();
      this.recit.scene()?.ecrireLeNom('');
    });
    effect(() => this.recit.scene()?.ecrireLeNom(this.nomSurLEau()));
    afterNextRender(() => zone.runOutsideAngular(() => this.suivreLeDefilement(fin.signal)));
    effect(() => {
      const enScene = this.recit.etat() === 'prete';
      for (const { nativeElement } of this.vues()) {
        if (!enScene) this.texteDe(nativeElement)?.style.removeProperty('opacity');
      }
    });
  }

  protected toucherLaConsigne(geste: MouseEvent): void {
    const cible = geste.target;
    if (!(cible instanceof Element) || !cible.closest('.lecon')) return;
    if (cible.closest('a, button')) return;
    const rang = this.recit.scene()?.consigneSous(geste) ?? null;
    if (rang !== null) this.exercice().repondre(rang);
  }

  private montrerLeChapitre({ target }: FocusEvent): void {
    if (!this.tabulation || this.recit.etat() !== 'prete') return;
    const rang = this.vues().findIndex(({ nativeElement }) =>
      nativeElement.contains(target as Node),
    );
    const chapitre = this.chapitres.at(rang);
    if (rang < 0 || !chapitre) return;
    const top = Math.floor(Math.min(chapitre.fin, Math.max(Math.ceil(chapitre.debut), scrollY)));
    scrollTo({ top, behavior: 'instant' });
  }

  protected garderLeNom(nom: string): void {
    this.nomDuVisiteur.garder(nom);
  }

  private suivreLeDefilement(signal: AbortSignal): void {
    const enCours: RecitEnCours = {
      vue: () => vueAuDefilement(this.chapitres, scrollY, innerHeight),
      masque: () => {
        const { top, bottom } = this.papier().nativeElement.getBoundingClientRect();
        return top <= 0 && bottom >= innerHeight;
      },
    };
    this.recit.enCours = enCours;
    const taille = new ResizeObserver(() => this.mesurer());
    for (const { nativeElement } of [...this.vues(), this.papier()]) taille.observe(nativeElement);
    addEventListener('scroll', () => this.estomperLesTextes(), { passive: true, signal });
    const tabuler = ({ type, key, ctrlKey, metaKey }: KeyboardEvent): void => {
      this.tabulation = type === 'keydown' && key === 'Tab' && !ctrlKey && !metaKey;
    };
    addEventListener('keydown', tabuler, { signal });
    addEventListener('keyup', tabuler, { signal });
    addEventListener('blur', () => (this.tabulation = false), { signal });
    addEventListener('focusin', (arrivee) => this.montrerLeChapitre(arrivee), { signal });
    signal.addEventListener('abort', () => {
      taille.disconnect();
      if (this.recit.enCours === enCours) this.recit.enCours = null;
    });
  }

  private mesurer(): void {
    this.chapitres = this.vues().map(({ nativeElement }) => {
      const { top, bottom } = nativeElement.getBoundingClientRect();
      return { debut: top + scrollY, fin: bottom + scrollY - innerHeight };
    });
    this.estomperLesTextes();
    this.recit.scene()?.reveiller();
  }

  private estomperLesTextes(): void {
    if (this.recit.etat() !== 'prete') return;
    for (const { nativeElement } of this.vues()) {
      const { top, bottom } = nativeElement.getBoundingClientRect();
      this.texteDe(nativeElement)?.style.setProperty(
        'opacity',
        String(opaciteDuTexte(top, bottom, innerHeight)),
      );
    }
  }

  private texteDe(vue: HTMLElement): HTMLElement | null {
    return vue.querySelector<HTMLElement>('.fixe');
  }
}
