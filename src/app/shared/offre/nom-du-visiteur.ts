import { Injectable } from '@angular/core';

export interface NomComplet {
  readonly firstName: string;
  readonly lastName: string;
}

export function separerLeNom(ecrit: string): NomComplet {
  const [firstName, ...reste] = ecrit.trim().split(/\s+/);
  return { firstName, lastName: reste.join(' ') };
}

@Injectable({ providedIn: 'root' })
export class NomDuVisiteur {
  private ecrit = '';

  garder(ecrit: string): void {
    this.ecrit = ecrit;
  }

  reprendre(): NomComplet {
    const nom = separerLeNom(this.ecrit);
    this.ecrit = '';
    return nom;
  }
}
