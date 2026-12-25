import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { z } from 'zod';
import {
  zCorrectionIndisponibleDto,
  zCorrectionRendueDto,
  zEpreuveResponseDto,
  zProgresDUneFormationDto,
} from '../../../../../contrat/zod.gen';
import { getApiBaseUrl } from '../../http/api-config';
import { sansLeCompte } from '../../http/sans-le-compte';
import type { AtelierPort } from '../../ports/atelier.port';
import { luPar } from './lu-par';

const zLesProgres = z.array(zProgresDUneFormationDto);
const zCorrection = z.union([zCorrectionRendueDto, zCorrectionIndisponibleDto]);

@Injectable()
export class AtelierHttpAdapter implements AtelierPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${getApiBaseUrl()}/ateliers`;

  readonly epreuve: AtelierPort['epreuve'] = (atelier) =>
    this.http
      .get<unknown>(`${this.baseUrl}/${atelier}/epreuve`, sansLeCompte())
      .pipe(luPar(zEpreuveResponseDto));

  readonly corriger: AtelierPort['corriger'] = (atelier, demande) =>
    this.http
      .post<unknown>(`${this.baseUrl}/${atelier}/corrections`, demande, sansLeCompte())
      .pipe(luPar(zCorrection));

  readonly compter: AtelierPort['compter'] = (formation, casRefait) =>
    this.http.post<unknown>(`${this.baseUrl}/${formation}/progres`, casRefait, sansLeCompte());

  readonly progres: AtelierPort['progres'] = () =>
    this.http.get<unknown>(`${this.baseUrl}/progres`).pipe(luPar(zLesProgres));
}
