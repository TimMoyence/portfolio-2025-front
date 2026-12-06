import { inject, type Provider } from '@angular/core';
import { API_DU_RENDU } from '../ssr/rendu-serveur';
import type { AppConfig } from './app-config.model';
import { APP_CONFIG } from './app-config.token';

export function configurationDeLApplication(environnement: AppConfig): Provider {
  return {
    provide: APP_CONFIG,
    useFactory: (): AppConfig => {
      const apiDuRendu = inject(API_DU_RENDU, { optional: true });
      return apiDuRendu === null ? environnement : { ...environnement, apiBaseUrl: apiDuRendu };
    },
  };
}
