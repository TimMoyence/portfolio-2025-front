import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CorrectionIndisponibleDto,
  CorrectionRendueDto,
  CorrigerUnAtelierRequestDto,
  EpreuveResponseDto,
} from '../../../../contrat/types.gen';
import type { SlugDeFormation } from '../config/formations-en-ligne';

export interface AtelierPort {
  epreuve(atelier: SlugDeFormation): Observable<EpreuveResponseDto>;
  corriger(
    atelier: SlugDeFormation,
    demande: CorrigerUnAtelierRequestDto,
  ): Observable<CorrectionRendueDto | CorrectionIndisponibleDto>;
}

export const ATELIER_PORT = new InjectionToken<AtelierPort>('ATELIER_PORT');
