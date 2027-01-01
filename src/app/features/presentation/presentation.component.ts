import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomCourtServi } from '../../core/seo/site-servi';
import { phasesDeLaMethode } from '../../shared/offre/socle-et-elan';
import {
  type AsiliClosing,
  AsiliClosingComponent,
  AsiliHeroComponent,
  type MorceauDeTitre,
  PortraitComponent,
} from '../../shared/sections';
import { cheminDeLaFiche, realisationDuSlug } from '../projets/realisations.data';

interface PresentationSkill {
  title: string;
  desc: string;
  stack: readonly string[];
}

interface Jalon {
  annee: string;
  titre: string;
  texte: string;
  mots: string;
  projet?: { nom: string; lien: string };
}

interface TempsDuParcours {
  titre: string;
  jalons: readonly Jalon[];
}

interface AvisSigne {
  extrait: string;
  auteur: string;
  lien: string;
}

const jalon = (annee: string, titre: string, texte: string, mots: string, slug?: string): Jalon => {
  const fiche = realisationDuSlug(slug);
  return {
    annee,
    titre,
    texte,
    mots,
    projet: fiche && { nom: fiche.titre, lien: `/${cheminDeLaFiche(fiche.slug)}` },
  };
};

@Component({
  selector: 'app-presentation',
  standalone: true,
  imports: [RouterLink, AsiliHeroComponent, AsiliClosingComponent, PortraitComponent],
  templateUrl: './presentation.component.html',
  styleUrl: './presentation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresentationComponent {
  protected readonly titre: readonly MorceauDeTitre[] = [
    { texte: $localize`:@@presentationHeroTitreDebut:Votre site, pensé avec vous, ` },
    {
      texte: $localize`:@@presentationHeroTitreAccent:prouvé avant d’être promis.`,
      aLaLigne: true,
      accent: true,
    },
  ];

  protected readonly heroLead = $localize`:@@presentationHeroLead:Je m’appelle Tim Moyence. Je crée des sites, des applications et des outils à Bordeaux, après six ans comme manager chez Decathlon. Artisans, commerces, petites entreprises\u00a0: vous m’expliquez votre métier, je le traduis en un outil simple, solide et fait pour durer.`;

  protected readonly reperes = [
    {
      nom: $localize`:@@presentationHeroMeta1Key:Basé à`,
      valeur: $localize`:@@presentationHeroMeta1Value:Bordeaux · France`,
    },
    {
      nom: $localize`:@@presentationHeroMeta2Key:Métier`,
      valeur: $localize`:@@presentationHeroMeta2Value:Sites web · apps mobiles · outils sur mesure`,
    },
    {
      nom: $localize`:@@presentationHeroMeta3Key:Méthode`,
      valeur: phasesDeLaMethode()
        .map(({ titre }) => titre)
        .join(' · '),
    },
    {
      nom: $localize`:@@presentationHeroMeta4Key:Aussi`,
      valeur: $localize`:@@presentationHeroMeta4Value:Formateur · Ipac, 2024–2026`,
    },
    {
      nom: $localize`:@@presentationHeroMeta5Key:Disponibilité`,
      valeur: $localize`:@@presentationHeroMeta5Value:Ouvert aux nouveaux projets`,
    },
  ];

  protected readonly introSignature = $localize`:@@presentationIntroSignature:— Tim Moyence, Asili Design`;

  protected readonly skills: readonly PresentationSkill[] = [
    {
      title: $localize`:@@presentationSkill1Title:Sites et applications`,
      desc: $localize`:@@presentationSkill1Desc:Des sites rapides et clairs, des apps mobiles et des outils sur mesure. Construits pour durer, faciles à faire évoluer.`,
      stack: [
        $localize`:@@presentationSkill1Stack1:Sites vitrines`,
        $localize`:@@presentationSkill1Stack2:Réservation en ligne`,
        $localize`:@@presentationSkill1Stack3:Apps mobiles`,
        $localize`:@@presentationSkill1Stack4:Outils sur mesure`,
      ],
    },
    {
      title: $localize`:@@presentationSkill2Title:IA utile & mesurée`,
      desc: $localize`:@@presentationSkill2Desc:L'IA comme levier, pas comme gadget. J'intègre des automatisations et des assistants qui font gagner du temps réel — sous contrôle humain, toujours.`,
      stack: [
        $localize`:@@presentationSkill2Stack1:Automatisations`,
        $localize`:@@presentationSkill2Stack2:Contrôle humain`,
        $localize`:@@presentationSkill2Stack3:Assistants`,
      ],
    },
    {
      title: $localize`:@@presentationSkill3Title:Conseil & stratégie`,
      desc: $localize`:@@presentationSkill3Desc:Avant la technique, la direction. Diagnostic, cadrage, priorisation\u00a0: je vous aide à décider quoi construire — et surtout quoi ne pas construire.`,
      stack: [
        $localize`:@@presentationSkill3Stack1:Diagnostic`,
        $localize`:@@presentationSkill3Stack2:Cadrage`,
        $localize`:@@presentationSkill3Stack3:Référencement`,
      ],
    },
  ];

  protected readonly aiMethodLead = $localize`:@@presentationAiMethodLead:J’utilise l’IA comme une petite équipe d’assistants\u00a0: l’un fait, un autre relit, un troisième cherche l’erreur. Moi, je décide et je valide. Chaque changement est essayé avant d’être gardé, même sur mes projets personnels.`;

  protected readonly aiMethodSteps = [
    {
      titre: $localize`:@@presentationAiMethodStep1Title:Chacun sa tâche`,
      phrase: $localize`:@@presentationAiMethodStep1Desc:Chaque assistant reçoit un travail précis, rien de plus.`,
    },
    {
      titre: $localize`:@@presentationAiMethodStep2Title:Une seconde lecture`,
      phrase: $localize`:@@presentationAiMethodStep2Desc:Un autre assistant relit\u00a0; rien ne passe sans contrôle.`,
    },
    {
      titre: $localize`:@@presentationAiMethodStep3Title:La chasse à l’erreur`,
      phrase: $localize`:@@presentationAiMethodStep3Desc:On cherche exprès à faire échouer le travail avant de le valider.`,
    },
    {
      titre: $localize`:@@presentationAiMethodStep4Title:L’essai d’abord`,
      phrase: $localize`:@@presentationAiMethodStep4Desc:Chaque changement a son essai\u00a0; ce qui marchait doit marcher encore.`,
    },
  ];

  protected readonly aiMethodRule = $localize`:@@presentationAiMethodRule:«\u00a0L’IA génère du contenu.<br/><em>Un expert génère des résultats.</em>\u00a0»`;

  protected readonly aiMethodRuleWho = $localize`:@@presentationAiMethodRuleWho:La règle d'or — la même que dans mes formations`;

  protected readonly timelineHeadLink = $localize`:@@presentationTimelineHeadLink:Voir mes travaux`;

  protected readonly frise: readonly TempsDuParcours[] = [
    {
      titre: $localize`:@@parcoursTerrain:Le terrain`,
      jalons: [
        jalon(
          $localize`:@@parcoursServiceAnnee:2012–17`,
          $localize`:@@parcoursServiceTitre:Restauration, puis Leroy Merlin`,
          $localize`:@@parcoursServiceTexte:Serveur, puis conseiller de vente\u00a0: l’accueil, le conseil, les devis, et des clients à servir chaque jour.`,
          $localize`:@@parcoursServiceMots:Service · Conseil · Devis`,
        ),
        jalon(
          $localize`:@@parcoursEtudesAnnee:2015–20`,
          $localize`:@@parcoursEtudesTitre:BTS, puis master de management`,
          $localize`:@@parcoursEtudesTexte:Management des unités commerciales, puis performance et stratégie commerciale, option entrepreneuriat.`,
          $localize`:@@parcoursEtudesMots:IDRAC · Talis Business School`,
        ),
        jalon(
          $localize`:@@parcoursDecathlonAnnee:2017–23`,
          $localize`:@@parcoursDecathlonTitre:Responsable de rayon chez Decathlon`,
          $localize`:@@parcoursDecathlonTexte:Six ans à recruter, former et animer une équipe, suivre les chiffres, fixer les priorités et lancer le pôle seconde vie du magasin. La matière première de ma façon de cadrer un projet aujourd’hui.`,
          $localize`:@@parcoursDecathlonMots:Équipe · Terrain · Chiffres`,
        ),
      ],
    },
    {
      titre: $localize`:@@parcoursBascule:La bascule`,
      jalons: [
        jalon(
          $localize`:@@parcoursOclockAnnee:2023`,
          $localize`:@@parcoursOclockTitre:Le code, à l’école O’clock`,
          $localize`:@@parcoursOclockTexte:Cinq mois intensifs pour passer du management au développement, avec d’emblée une exigence forte\u00a0: un test avant chaque changement, des mises en ligne automatisées.`,
          $localize`:@@parcoursOclockMots:Exigence · Tests · Spécialité back`,
        ),
        jalon(
          $localize`:@@parcoursGeevAnnee:2024`,
          $localize`:@@parcoursGeevTitre:Stage en IA chez Geev`,
          $localize`:@@parcoursGeevTexte:Trois mois à construire des assistants de rédaction, à modérer des photos et à repérer les annonces en double, avec 90\u00a0% de précision.`,
          $localize`:@@parcoursGeevMots:IA appliquée · Automatisation`,
        ),
        jalon(
          $localize`:@@parcoursBeecomingAnnee:2024–25`,
          $localize`:@@parcoursBeecomingTitre:Alternance chez beecoming, bachelor à l’EPSI`,
          $localize`:@@parcoursBeecomingTexte:Développeur et responsable de projets\u00a0: une app mobile créée de zéro pour suivre des chais de cognac, et 90\u00a0% de temps de chargement en moins. En parallèle, le bachelor en développement, option intelligence artificielle.`,
          $localize`:@@parcoursBeecomingMots:App mobile · Projets · Diplôme`,
          'gestion-de-chais',
        ),
        jalon(
          $localize`:@@parcoursIpacAnnee:2024–26`,
          $localize`:@@parcoursIpacTitre:Formateur à l’Ipac`,
          $localize`:@@parcoursIpacTexte:Management, mathématiques appliquées et informatique, enseignés en bachelor à de futurs professionnels des ressources humaines et du commerce.`,
          $localize`:@@parcoursIpacMots:Formateur · Bachelor`,
        ),
        jalon(
          $localize`:@@parcoursCertificationAnnee:2025`,
          $localize`:@@parcoursCertificationTitre:Certification en IA et data science`,
          $localize`:@@parcoursCertificationTexte:Développeur en intelligence artificielle et data science, certifié en novembre 2025 par Réseau Compétences et Développement.`,
          $localize`:@@parcoursCertificationMots:IA · Data science`,
        ),
      ],
    },
    {
      titre: $localize`:@@parcoursProduits:Les produits`,
      jalons: [
        jalon(
          $localize`:@@parcoursAsiliAnnee:2023 →`,
          $localize`:@@parcoursAsiliTitre:Asili Design`,
          $localize`:@@parcoursAsiliTexte:Des sites, des outils métier et des automatisations pour des indépendants, des artisans et de jeunes entreprises. Mes premiers clients sont toujours mes clients.`,
          $localize`:@@parcoursAsiliMots:Indépendant · Bordeaux et à distance`,
        ),
        jalon(
          $localize`:@@parcoursMusaiumAnnee:2025`,
          $localize`:@@parcoursMusaiumTitre:Une base commune, et Musaium`,
          $localize`:@@parcoursMusaiumTexte:Un même socle fait tourner plusieurs outils en ligne\u00a0: le diagnostic gratuit et les formations, avec comptes personnels, respect de vos données et ressources offertes. La même année commence Musaium, la visite de musée guidée par l’IA.`,
          $localize`:@@parcoursMusaiumMots:Plusieurs outils · En ligne · Musées · IA`,
          'musaium',
        ),
        jalon(
          $localize`:@@parcoursExpertGestionAnnee:2026 →`,
          $localize`:@@parcoursExpertGestionTitre:Expert Gestion`,
          $localize`:@@parcoursExpertGestionTexte:Responsable transformation digitale, IA et produits digitaux d’un réseau national d’experts en gestion\u00a0: refonte des outils internes, espace en ligne pour les experts, IA dans le travail quotidien.`,
          $localize`:@@parcoursExpertGestionMots:Produit · Transformation · IA`,
          'portail-eg',
        ),
      ],
    },
  ];

  protected readonly traduits = !inject(LOCALE_ID).startsWith('fr');

  protected readonly avis: readonly AvisSigne[] = [
    {
      extrait: $localize`:@@avisFillatreExtrait:Tim a été irréprochable dans son travail, son sérieux, son engagement, et sa montée en compétence technique.`,
      auteur: 'Alexandre Fillatre',
      lien: $localize`:@@avisFillatreLien:CTO de Geev, mon responsable · avril 2025`,
    },
    {
      extrait: $localize`:@@avisEstradeExtrait:Il a cru en moi et m’a offert une opportunité dans un domaine que je ne connaissais pas […]`,
      auteur: 'Bastien Estrade',
      lien: $localize`:@@avisEstradeLien:Ancien collaborateur chez Decathlon · août 2023`,
    },
  ];

  protected readonly closing: AsiliClosing = {
    faq: {
      title: $localize`:@@presentationFaqTitle:Ce qu’on me demande souvent.`,
      items: [
        {
          question: $localize`:@@presentationFaq1Q:Travaillez-vous avec des non-techniciens\u00a0?`,
          reponse: $localize`:@@presentationFaq1A:Absolument — c'est même mon terrain de prédilection. Je traduis le technique en décisions claires, sans jargon. Vous n'avez pas besoin de comprendre le code pour piloter un bon projet.`,
        },
        {
          question: $localize`:@@presentationFaq2Q:Quels types de projets prenez-vous\u00a0?`,
          reponse: $localize`:@@presentationFaq2A:Des interventions ciblées aux projets structurants, en passant par l'accompagnement dans la durée. Le périmètre est défini sur votre besoin réel, pas sur un catalogue figé.`,
        },
        {
          question: $localize`:@@presentationFaq3Q:L'IA est-elle obligatoire dans vos projets\u00a0?`,
          reponse: $localize`:@@presentationFaq3A:Jamais. L'IA est un levier parmi d'autres. Si elle apporte une valeur mesurable, on l'intègre proprement. Sinon, on s'en passe — la sobriété est une qualité.`,
        },
        {
          question: $localize`:@@presentationFaq4Q:Comment démarre-t-on\u00a0?`,
          reponse: $localize`:@@presentationFaq4A:Par une conversation. Décrivez votre situation via la page contact\u00a0; je reviens vers vous avec un regard honnête et une proposition de cadrage — pas un devis générique.`,
        },
      ],
    },
    cta: {
      title: $localize`:@@presentationCtaTitle:Votre projet mérite d’être clarifié avant d’être construit.`,
      actions: [
        {
          libelle: $localize`:@@presentationCtaPrimary:Démarrer la conversation`,
          lien: '/contact',
        },
        {
          libelle: nomCourtServi('/offer'),
          lien: '/offer',
        },
      ],
    },
  };
}
