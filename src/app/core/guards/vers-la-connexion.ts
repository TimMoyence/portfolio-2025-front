import type { NavigationExtras, Router, UrlTree } from '@angular/router';

export const CHEMIN_DE_CONNEXION = '/login';

export function retourApresConnexion(returnUrl: string): NavigationExtras {
  return { queryParams: { returnUrl: returnUrl.split('#')[0] } };
}

export function versLaConnexion(router: Router, returnUrl: string): UrlTree {
  return router.createUrlTree([CHEMIN_DE_CONNEXION], retourApresConnexion(returnUrl));
}
