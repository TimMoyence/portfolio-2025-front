import { ChangeDetectionStrategy, Component, LOCALE_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomCourtServi } from '../../core/seo/site-servi';
import type { BesoinDeContact } from '../../shared/offre/besoins';
import { delaiDeMiseEnLigne, faqDuSite, prixPlancher } from '../../shared/offre/prix-et-delai';
import { ENGAGEMENTS_INCLUS } from '../../shared/offre/socle-et-elan';
import {
  type AsiliClosing,
  AsiliClosingComponent,
  AsiliHeroComponent,
  ListeDeProjetsComponent,
  type MorceauDeTitre,
  SocleEtElanComponent,
} from '../../shared/sections';
import { projetDeLaListe, REALISATIONS } from '../projets/realisations.data';

interface Formule {
  readonly titre: string;
  readonly promesse: string;
  readonly prix: string;
  readonly besoin: BesoinDeContact;
}

@Component({
  selector: 'app-offer',
  standalone: true,
  imports: [
    RouterLink,
    AsiliHeroComponent,
    SocleEtElanComponent,
    ListeDeProjetsComponent,
    AsiliClosingComponent,
  ],
  templateUrl: './offer.component.html',
  styleUrl: './offer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfferComponent {
  private readonly locale = inject(LOCALE_ID);

  protected readonly titre: readonly MorceauDeTitre[] = [
    { texte: $localize`:@@offreTitre:Créer un site` },
  ];

  protected readonly heroLead = $localize`:@@offreAccroche:Un site qui dit ce que vous faites, qu’on trouve sur Google et dans les réponses des IA, et qui fait appeler. Je l’écris avec vous, je le construis, puis je vous apprends à le faire vivre.`;

  private readonly surDevis = $localize`:@@offreSurDevis:Sur devis`;

  protected readonly formules: readonly Formule[] = [
    {
      titre: $localize`:@@offreVitrineTitre:Site vitrine`,
      promesse: $localize`:@@offreVitrinePromesse:Quelques pages claires qui présentent votre métier et font appeler.`,
      prix: `${prixPlancher(this.locale)}, ${delaiDeMiseEnLigne()}`,
      besoin: 'creer',
    },
    {
      titre: $localize`:@@offreReservationTitre:Site + réservation`,
      promesse: $localize`:@@offreReservationPromesse:Votre site, avec la prise de rendez-vous ou la réservation en ligne.`,
      prix: this.surDevis,
      besoin: 'creer',
    },
    {
      titre: $localize`:@@offreAppTitre:App mobile`,
      promesse: $localize`:@@offreAppPromesse:Une application pour vos clients ou vos équipes, sur iPhone et Android.`,
      prix: this.surDevis,
      besoin: 'app-mobile',
    },
  ];

  protected readonly diagnostic = nomCourtServi('/growth-audit');

  protected readonly engagements = ENGAGEMENTS_INCLUS;

  protected readonly apercu = REALISATIONS.filter(({ famille }) => famille === 'sites').map(
    projetDeLaListe,
  );

  protected readonly closing: AsiliClosing = {
    faq: {
      title: $localize`:@@offerFaqTitle:Avant de se lancer.`,
      items: [
        ...faqDuSite(this.locale),
        {
          question: $localize`:@@offreFaqRepriseQuestion:Pouvez-vous reprendre mon site actuel\u00a0?`,
          reponse: $localize`:@@offreFaqRepriseReponse:Oui. Je garde ce qui fonctionne, je refais le reste, et vos visiteurs ne perdent pas leurs repères. Le diagnostic gratuit est un bon point de départ.`,
        },
        {
          question: $localize`:@@offerFaq4Q:Travaillez-vous à distance\u00a0?`,
          reponse: $localize`:@@offerFaq4A:Basé à Bordeaux, je travaille avec des clients partout en France, à distance comme en présentiel selon les besoins. La proximité humaine ne dépend pas de la géographie.`,
        },
      ],
    },
    cta: {
      title: $localize`:@@offreAppelTitre:Décrivez votre métier. Je vous réponds avec une proposition claire.`,
      actions: [
        { libelle: $localize`:@@offerCtaPrimary:Démarrer la conversation`, lien: '/contact' },
        { libelle: $localize`:@@offerCtaSecondary:Voir les travaux`, lien: '/projets' },
      ],
    },
  };
}
