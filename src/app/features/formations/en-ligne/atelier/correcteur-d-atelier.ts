import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, NgZone } from '@angular/core';
import { firstValueFrom, type ObservedValueOf } from 'rxjs';
import type { CorrigerUnAtelierRequestDto } from '../../../../../../contrat/types.gen';
import type { SlugDAtelier } from '../../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT, type AtelierPort } from '../../../../core/ports/atelier.port';
import { resoudreLEpreuve } from './anti-robot/preuve-de-calcul';

const STATUT_EPREUVE_REFUSEE = 403;

type EpreuveResolue = Required<Pick<CorrigerUnAtelierRequestDto, 'epreuve' | 'solution'>>;
type Saisie = Omit<CorrigerUnAtelierRequestDto, keyof EpreuveResolue>;
type Correction = ObservedValueOf<ReturnType<AtelierPort['corriger']>>;

const estUneEpreuveRefusee = (erreur: unknown): boolean =>
  erreur instanceof HttpErrorResponse && erreur.status === STATUT_EPREUVE_REFUSEE;

@Injectable()
export class CorrecteurDAtelier {
  private readonly port = inject(ATELIER_PORT);
  private readonly zone = inject(NgZone);
  private enPreparation: Promise<EpreuveResolue | null> | null = null;

  preparer(atelier: SlugDAtelier): void {
    this.enPreparation ??= this.resoudre(atelier).catch(() => null);
  }

  async corriger(atelier: SlugDAtelier, saisie: Saisie): Promise<Correction> {
    try {
      return await this.envoyer(atelier, saisie);
    } catch (erreur) {
      if (estUneEpreuveRefusee(erreur)) {
        return this.envoyer(atelier, saisie);
      }
      throw erreur;
    }
  }

  private async envoyer(atelier: SlugDAtelier, saisie: Saisie): Promise<Correction> {
    const preparee = await this.enPreparation;
    this.enPreparation = null;
    const epreuve = preparee ?? (await this.resoudre(atelier));
    return firstValueFrom(this.port.corriger(atelier, { ...saisie, ...epreuve }));
  }

  private async resoudre(atelier: SlugDAtelier): Promise<EpreuveResolue> {
    const epreuve = await firstValueFrom(this.port.epreuve(atelier));
    const solution = await this.zone.runOutsideAngular(() => resoudreLEpreuve(epreuve));
    return { epreuve: epreuve.jeton, solution };
  }
}
