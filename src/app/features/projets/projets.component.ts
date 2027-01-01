import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomCourtServi } from '../../core/seo/site-servi';
import {
  type AsiliCta,
  AsiliCtaBandComponent,
  AsiliHeroComponent,
  AsiliMethodComponent,
  type AsiliMethodStep,
  ListeDeProjetsComponent,
  type MorceauDeTitre,
} from '../../shared/sections';
import { FAMILLES_DE_REALISATIONS, projetDeLaListe, REALISATIONS } from './realisations.data';

@Component({
  selector: 'app-projets',
  standalone: true,
  imports: [
    AsiliHeroComponent,
    ListeDeProjetsComponent,
    AsiliMethodComponent,
    AsiliCtaBandComponent,
    RouterLink,
  ],
  templateUrl: './projets.component.html',
  styleUrl: './projets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjetsComponent {
  protected readonly titre: readonly MorceauDeTitre[] = [
    {
      texte: $localize`:Titre des réalisations, première ligne@@projetsHeroTitreDebut:Des projets`,
    },
    {
      texte: $localize`:Titre des réalisations, avant l’accent@@projetsHeroTitreSuite:à regarder `,
      aLaLigne: true,
    },
    {
      texte: $localize`:Titre des réalisations, en accent@@projetsHeroTitreAccent:de près`,
      accent: true,
    },
    { texte: '.' },
  ];

  protected readonly heroLead = $localize`:@@projetsHeroLead:Chaque projet part d’un besoin réel et finit par un outil qui tient dans le temps. Voici des réalisations web, métier et IA construites sur des situations concrètes.`;

  protected readonly familles = FAMILLES_DE_REALISATIONS.map((famille) => ({
    ...famille,
    ancre: `famille-${famille.id}`,
    projets: REALISATIONS.filter((realisation) => realisation.famille === famille.id).map(
      projetDeLaListe,
    ),
  }));

  protected readonly methodSteps: readonly AsiliMethodStep[] = [
    {
      title: $localize`:@@projetsMethodStep1Title:Comprendre`,
      desc: $localize`:@@projetsMethodStep1Desc:Cartographier le besoin réel avant tout.`,
    },
    {
      title: $localize`:@@projetsMethodStep2Title:Déployer`,
      desc: $localize`:@@projetsMethodStep2Desc:Des outils robustes, dimensionnés juste.`,
    },
    {
      title: $localize`:@@projetsMethodStep3Title:Éprouver`,
      desc: $localize`:@@projetsMethodStep3Desc:Confronter à l’usage, mesurer, ajuster.`,
    },
    {
      title: $localize`:@@projetsMethodStep4Title:Faire durer`,
      desc: $localize`:@@projetsMethodStep4Desc:L’outil grandit avec vous.`,
    },
  ];

  protected readonly appel: AsiliCta = {
    title: $localize`:@@projetsCtaTitle:Racontez-moi votre situation. On verra ce qui mérite d’être construit.`,
    actions: [
      { libelle: $localize`:@@projetsCtaPrimary:Démarrer la conversation`, lien: '/contact' },
      { libelle: nomCourtServi('/growth-audit'), lien: '/growth-audit' },
    ],
  };
}
