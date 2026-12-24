import { ChangeDetectionStrategy, Component, LOCALE_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AtlasComponent, type FamilleDuCiel } from '../../shared/components/atlas/atlas.component';
import { ChoixDeLaVueComponent } from '../../shared/components/atlas/choix-de-la-vue.component';
import { FiletDeSectionDirective } from '../../shared/directives/filet-de-section.directive';
import { ENTREES_DE_FORMATION } from '../../core/config/formations/familles-de-formation';
import { faqDuSite } from '../../shared/offre/prix-et-delai';
import {
  AsiliCtaBandComponent,
  type AsiliCta,
  AsiliFaqComponent,
  AsiliHeroComponent,
  AsiliProjectsGridComponent,
  type AsiliProject,
  type MorceauDeTitre,
  PortraitComponent,
  SocleEtElanComponent,
} from '../../shared/sections';
import { BoutonDuSonComponent } from './son/bouton-du-son.component';
import { MaConstellationComponent } from './ma-constellation/ma-constellation.component';
import {
  FAMILLES_DE_REALISATIONS,
  REALISATIONS,
  carteDeRealisation,
  cheminDeLaFiche,
  vitrineDeLAccueil,
} from '../projets/realisations.data';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    FiletDeSectionDirective,
    AsiliHeroComponent,
    AtlasComponent,
    ChoixDeLaVueComponent,
    BoutonDuSonComponent,
    MaConstellationComponent,
    PortraitComponent,
    SocleEtElanComponent,
    AsiliProjectsGridComponent,
    AsiliFaqComponent,
    AsiliCtaBandComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  protected readonly titre: readonly MorceauDeTitre[] = [
    {
      texte: $localize`:Titre de l’accueil, avant l’accent@@homeHeroTitreDebut:Votre métier mérite mieux qu’une page `,
    },
    {
      texte: $localize`:Titre de l’accueil, en accent@@homeHeroTitreAccent:qu’on ne trouve pas`,
      accent: true,
    },
    { texte: '.' },
  ];

  protected readonly heroChip = $localize`:@@homeHeroKicker:Création de sites web · Bordeaux`;

  protected readonly heroLead = $localize`:@@homeHeroAccroche:Je crée le site des artisans, commerces et indépendants\u00a0: clair à lire, facile à trouver, sur Google comme dans les réponses des IA, avant vos concurrents. Vous parlez de votre métier, je m’occupe du reste.`;

  protected readonly ciel: readonly FamilleDuCiel[] = FAMILLES_DE_REALISATIONS.map(
    ({ id, titre }) => ({
      titre,
      projets: REALISATIONS.filter(({ famille }) => famille === id).map((realisation) => ({
        slug: realisation.slug,
        titre: realisation.titre,
        lien: `/${cheminDeLaFiche(realisation.slug)}`,
        constellation: realisation.constellation,
      })),
    }),
  );

  protected readonly planKicker = $localize`:@@homePlanKicker:Le plan`;

  protected readonly projectsKicker = $localize`:@@homeProjectsKicker:Preuve de savoir-faire`;
  protected readonly projectsHeadLink = $localize`:@@homeProjectsHeadLink:Voir toutes les réalisations`;

  protected readonly projects: readonly AsiliProject[] =
    vitrineDeLAccueil().map(carteDeRealisation);

  protected readonly formations = ENTREES_DE_FORMATION;

  protected readonly faqKicker = $localize`:@@homeFaqKicker:Questions fréquentes`;
  protected readonly faqTitre = $localize`:@@homeFaqTitre:Vos questions, avant de vous lancer.`;
  protected readonly faq = faqDuSite(inject(LOCALE_ID));

  protected readonly appel: AsiliCta = {
    kicker: $localize`:@@homeAppelKicker:Votre site, maintenant`,
    title: $localize`:@@homeAppelTitre:Parlons de votre site.`,
    lead: $localize`:@@homeAppelTexte:Dites-moi en quelques lignes ce que vous faites et qui vous voulez toucher. Je vous réponds avec une proposition claire.`,
  };
}
