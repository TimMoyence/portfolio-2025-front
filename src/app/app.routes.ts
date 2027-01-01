import type { Routes } from '@angular/router';
import {
  cheminDuCoursEnSeance,
  cleSeoDuCoursEnSeance,
  COURS_EN_SEANCE,
} from './core/config/cours-en-seance';
import { FORMATIONS_EN_LIGNE } from './core/config/formations/formations-en-ligne';
import { authGuard } from './core/guards/auth.guard';
import { coursEntreeGuard } from './core/guards/cours-entree.guard';
import { roleGuard } from './core/guards/role.guard';
import {
  cheminDeLaFiche,
  cleSeoDeLaRealisation,
  REALISATIONS,
} from './features/projets/realisations.data';

const pageDuLienDeLaNewsletter = () =>
  import('./features/articles/newsletter/lien-de-la-newsletter.component').then(
    (m) => m.LienDeLaNewsletterComponent,
  );

const pageDUneRealisation = () =>
  import('./features/projets/fiche/realisation.component').then((m) => m.RealisationComponent);

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
    data: {
      seoKey: 'home',
      lieu: 'accueil',
      fond: 'nuit',
    },
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/connexion/auth.component').then((m) => m.AuthComponent),
    data: {
      seoKey: 'login',
      fond: 'nuit',
    },
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/connexion/auth.component').then((m) => m.AuthComponent),
    data: {
      seoKey: 'register',
      fond: 'nuit',
    },
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/mot-de-passe-oublie/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
    data: {
      seoKey: 'forgot-password',
      fond: 'nuit',
    },
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reinitialisation/reset-password.component').then(
        (m) => m.ResetPasswordComponent,
      ),
    data: {
      seoKey: 'reset-password',
      fond: 'nuit',
    },
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/verification/verify-email.component').then(
        (m) => m.VerifyEmailComponent,
      ),
    data: {
      seoKey: 'verify-email',
      fond: 'nuit',
    },
  },
  {
    path: 'newsletter/confirm',
    loadComponent: pageDuLienDeLaNewsletter,
    data: { seoKey: 'newsletter-confirm', lien: 'confirmation', fond: 'nuit' },
  },
  {
    path: 'newsletter/unsubscribe',
    loadComponent: pageDuLienDeLaNewsletter,
    data: { seoKey: 'newsletter-unsubscribe', lien: 'desabonnement', fond: 'nuit' },
  },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then((m) => m.ProfileComponent),
    data: {
      seoKey: 'profile',
      fond: 'nuit',
    },
  },
  {
    path: 'profil/progres-des-formations',
    canActivate: [authGuard, roleGuard('admin')],
    loadComponent: () =>
      import('./features/formations/progres/progres.component').then((m) => m.ProgresComponent),
    data: {
      seoKey: 'formations-progres',
      fond: 'nuit',
    },
  },
  {
    path: 'presentation',
    loadComponent: () =>
      import('./features/presentation/presentation.component').then((m) => m.PresentationComponent),
    data: {
      seoKey: 'presentation',
      lieu: 'tim',
      fond: 'nuit',
    },
  },
  {
    path: 'projets',
    loadComponent: () =>
      import('./features/projets/projets.component').then((m) => m.ProjetsComponent),
    data: {
      seoKey: 'projets',
      lieu: 'travaux',
      fond: 'nuit',
    },
  },
  ...REALISATIONS.map(({ slug }) => ({
    path: cheminDeLaFiche(slug),
    loadComponent: pageDUneRealisation,
    data: {
      seoKey: cleSeoDeLaRealisation(slug),
      lieu: slug,
      fond: 'nuit',
      slug,
    },
  })),
  {
    path: 'articles',
    loadComponent: () =>
      import('./features/articles/liste/articles-list.component').then(
        (m) => m.ArticlesListComponent,
      ),
    data: {
      seoKey: 'articles',
      lieu: 'journal',
      fond: 'nuit',
    },
  },
  {
    path: 'articles/:slug',
    loadComponent: () =>
      import('./features/articles/fiche/article-detail.component').then(
        (m) => m.ArticleDetailComponent,
      ),
    data: {
      fond: 'nuit',
    },
  },
  {
    path: 'offer',
    loadComponent: () => import('./features/offer/offer.component').then((m) => m.OfferComponent),
    data: {
      seoKey: 'offer',
      lieu: 'creer',
      fond: 'nuit',
    },
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./features/contact/contact.component').then((m) => m.ContactComponent),
    data: {
      seoKey: 'contact',
      lieu: 'contact',
      fond: 'nuit',
    },
  },
  {
    path: 'terms',
    loadComponent: () =>
      import('./features/annexes/terms/terms.component').then((m) => m.TermsComponent),
    data: {
      seoKey: 'terms',
      fond: 'nuit',
    },
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./features/annexes/privacy/privacy.component').then((m) => m.PrivacyComponent),
    data: {
      seoKey: 'privacy',
      fond: 'nuit',
    },
  },
  {
    path: 'growth-audit',
    loadComponent: () =>
      import('./features/growth-audit/growth-audit.component').then((m) => m.GrowthAuditComponent),
    data: {
      seoKey: 'growth-audit',
      lieu: 'diagnostic',
      fond: 'nuit',
    },
  },
  {
    path: 'formations',
    loadComponent: () =>
      import('./features/formations/catalogue/formations-list.component').then(
        (m) => m.FormationsListComponent,
      ),
    data: {
      seoKey: 'formations',
      lieu: 'apprendre',
      fond: 'nuit',
    },
  },
  ...(['digitale', 'cours'] as const).map((famille) => ({
    path: `formations/${famille}`,
    loadComponent: () =>
      import('./features/formations/catalogue/formations-list.component').then(
        (m) => m.FormationsListComponent,
      ),
    data: { seoKey: `formations-${famille}`, lieu: 'apprendre', fond: 'nuit', famille },
  })),
  ...COURS_EN_SEANCE.map((slug) => ({
    path: cheminDuCoursEnSeance(slug),
    canActivate: [coursEntreeGuard],
    children: [],
    data: {
      seoKey: cleSeoDuCoursEnSeance(slug),
      coursSlug: slug,
    },
  })),
  ...FORMATIONS_EN_LIGNE.map(({ slug }) => ({
    path: `formations/${slug}`,
    loadComponent: () =>
      import('./features/formations/en-ligne/page/formation-en-ligne.component').then(
        (m) => m.FormationEnLigneComponent,
      ),
    data: {
      seoKey: `formations-${slug}`,
      fond: 'nuit',
      slug,
    },
  })),
  {
    path: 'cours/rejoindre',
    loadComponent: () =>
      import('./features/cours/etudiant/cours-etudiant.component').then(
        (m) => m.CoursEtudiantComponent,
      ),
    data: {
      seoKey: 'cours-rejoindre',
      coquille: false,
    },
  },
  {
    path: 'cours/presenter/:slug',
    canActivate: [authGuard, roleGuard('teacher')],
    loadComponent: () =>
      import('./features/cours/presentateur/cours-presentateur.component').then(
        (m) => m.CoursPresentateurComponent,
      ),
    data: {
      seoKey: 'cours-presenter',
      coquille: false,
    },
  },
  {
    path: 'cours/presenter/:slug/livret',
    canActivate: [authGuard, roleGuard('teacher')],
    loadComponent: () =>
      import('./features/cours/presentateur/livret/cours-livret.component').then(
        (m) => m.CoursLivretComponent,
      ),
    data: {
      seoKey: 'cours-livret',
      coquille: false,
    },
  },
  {
    path: 'cours/presenter/:slug/scene/:sessionId',
    canActivate: [authGuard, roleGuard('teacher')],
    loadComponent: () =>
      import('./features/cours/presentateur/cours-scene.component').then(
        (m) => m.CoursSceneComponent,
      ),
    data: {
      seoKey: 'cours-scene',
      coquille: false,
    },
  },
  {
    path: 'cours/seance/:sessionId/synthese',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/cours/presentateur/bilan/cours-synthese.component').then(
        (m) => m.CoursSyntheseComponent,
      ),
    data: {
      seoKey: 'cours-synthese',
    },
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/annexes/not-found/not-found.component').then((m) => m.NotFoundComponent),
    data: {
      seoKey: 'not-found',
      fond: 'nuit',
    },
  },
];
