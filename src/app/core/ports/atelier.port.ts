import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CorrectionIndisponibleDto,
  CorrectionRendueDto,
  CorrigerUnAtelierRequestDto,
  EpreuveResponseDto,
} from '../../../../contrat/types.gen';
import type { SlugDAtelier } from '../config/formations/formations-en-ligne';

export interface AtelierPort {
  epreuve(atelier: SlugDAtelier): Observable<EpreuveResponseDto>;
  corriger(
    atelier: SlugDAtelier,
    demande: CorrigerUnAtelierRequestDto,
  ): Observable<CorrectionRendueDto | CorrectionIndisponibleDto>;
}

export const ATELIER_PORT = new InjectionToken<AtelierPort>('ATELIER_PORT');
