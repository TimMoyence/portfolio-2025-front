import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { vaVersLApi } from '../api-config';
import { ADRESSE_DU_VISITEUR } from '../../ssr/rendu-serveur';

export const adresseDuVisiteurInterceptor: HttpInterceptorFn = (req, next) => {
  const adresse = inject(ADRESSE_DU_VISITEUR, { optional: true });
  return adresse !== null && vaVersLApi(req.url)
    ? next(req.clone({ setHeaders: { 'X-Forwarded-For': adresse } }))
    : next(req);
};
