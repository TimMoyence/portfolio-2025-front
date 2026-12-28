import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CasRefaitRequestDto,
  CorrectionIndisponibleDto,
  CorrectionRendueDto,
  CorrigerUnAtelierRequestDto,
  EpreuveResponseDto,
  ProgresDUneFormationDto,
} from '../../../../contrat/types.gen';
import type { SlugDAtelier, SlugDeFormation } from '../config/formations/formations-en-ligne';

export interface AtelierPort {
  epreuve(atelier: SlugDAtelier): Observable<EpreuveResponseDto>;
  corriger(
    atelier: SlugDAtelier,
    demande: CorrigerUnAtelierRequestDto,
  ): Observable<CorrectionRendueDto | CorrectionIndisponibleDto>;
  compter(formation: SlugDeFormation, casRefait: CasRefaitRequestDto): Observable<unknown>;
  progres(): Observable<readonly ProgresDUneFormationDto[]>;
}

export const ATELIER_PORT = new InjectionToken<AtelierPort>('ATELIER_PORT');
