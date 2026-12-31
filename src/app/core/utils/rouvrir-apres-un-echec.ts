import { DOCUMENT, isPlatformBrowser, Location } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { type NavigationError, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
class EchecsDeChargement {
  readonly vus = new Set<string>();
}

export async function rouvrirApresUnEchec({ url, error }: NavigationError): Promise<void> {
  const { vus } = inject(EchecsDeChargement);
  const router = inject(Router);
  const { location } = inject(DOCUMENT);
  const adresse = inject(Location).prepareExternalUrl(url);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

  const echec = String(error);
  if (!vus.has(echec)) {
    vus.add(echec);
    return;
  }
  const quittee = router.url;
  const servie = await fetch(adresse, { method: 'HEAD' }).then(
    ({ ok }) => ok,
    () => false,
  );
  if (servie && !router.getCurrentNavigation() && router.url === quittee) location.assign(adresse);
}
