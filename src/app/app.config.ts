import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import type { ApplicationConfig } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
  withI18nSupport,
} from '@angular/platform-browser';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthHttpAdapter } from './core/adapters/auth/auth-http.adapter';
import { AtelierHttpAdapter } from './core/adapters/formations/atelier-http.adapter';
import { AuditRequestHttpAdapter } from './core/adapters/audit-request-http.adapter';
import { ContactHttpAdapter } from './core/adapters/contact-http.adapter';
import { LeadMagnetHttpAdapter } from './core/adapters/lead-magnet-http.adapter';
import { NewsletterHttpAdapter } from './core/adapters/newsletter-http.adapter';
import { PresentationHttpAdapter } from './core/adapters/formations/presentation-http.adapter';
import { FormationsHttpAdapter } from './core/adapters/formations/formations-http.adapter';
import { configurationDeLApplication } from './core/config/configuration-de-l-application';
import { authInterceptor } from './core/http/interceptors/auth.interceptor';
import { adresseDuVisiteurInterceptor } from './core/http/interceptors/adresse-du-visiteur.interceptor';
import { requestIdInterceptor } from './core/http/interceptors/request-id.interceptor';
import { ATELIER_PORT } from './core/ports/atelier.port';
import { AUTH_PORT } from './core/ports/auth.port';
import { AUDIT_REQUEST_PORT } from './core/ports/audit-request.port';
import { CONTACT_PORT } from './core/ports/contact.port';
import { FORMATIONS_PORT } from './core/ports/formations.port';
import { LEAD_MAGNET_PORT } from './core/ports/lead-magnet.port';
import { NEWSLETTER_PORT } from './core/ports/newsletter.port';
import { PRESENTATION_PORT } from './core/ports/presentation.port';
import { transitionDeVignette } from './features/projets/fiche/transition-de-vignette';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: transitionDeVignette,
      }),
    ),
    provideClientHydration(
      withEventReplay(),
      withI18nSupport(),
      withHttpTransferCacheOptions({
        includePostRequests: false,
        filter: (req) => !req.url.includes('/auth/'),
      }),
    ),
    provideHttpClient(
      withInterceptors([authInterceptor, requestIdInterceptor, adresseDuVisiteurInterceptor]),
      withFetch(),
    ),
    configurationDeLApplication(environment),
    {
      provide: AUTH_PORT,
      useClass: AuthHttpAdapter,
    },
    {
      provide: CONTACT_PORT,
      useClass: ContactHttpAdapter,
    },
    {
      provide: AUDIT_REQUEST_PORT,
      useClass: AuditRequestHttpAdapter,
    },
    {
      provide: LEAD_MAGNET_PORT,
      useClass: LeadMagnetHttpAdapter,
    },
    {
      provide: PRESENTATION_PORT,
      useClass: PresentationHttpAdapter,
    },
    {
      provide: ATELIER_PORT,
      useClass: AtelierHttpAdapter,
    },
    {
      provide: FORMATIONS_PORT,
      useClass: FormationsHttpAdapter,
    },
    {
      provide: NEWSLETTER_PORT,
      useClass: NewsletterHttpAdapter,
    },
  ],
};
