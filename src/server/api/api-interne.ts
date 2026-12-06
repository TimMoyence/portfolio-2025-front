import { HTTP_TRANSFER_CACHE_ORIGIN_MAP } from '@angular/common/http';
import type { StaticProvider } from '@angular/core';
import type { AppConfig } from '../../app/core/config/app-config.model';
import { ADRESSE_DU_VISITEUR, API_DU_RENDU } from '../../app/core/ssr/rendu-serveur';

export function fournisseursDuRendu(
  environnement: AppConfig,
  apiInterne: string | null,
): (adresse: string | undefined) => StaticProvider[] {
  if (apiInterne === null) {
    return () => [];
  }
  const socle: StaticProvider[] = [
    { provide: API_DU_RENDU, useValue: apiInterne },
    {
      provide: HTTP_TRANSFER_CACHE_ORIGIN_MAP,
      useValue: { [new URL(apiInterne).origin]: new URL(environnement.apiBaseUrl).origin },
    },
  ];
  return (adresse) =>
    adresse === undefined ? socle : [...socle, { provide: ADRESSE_DU_VISITEUR, useValue: adresse }];
}
