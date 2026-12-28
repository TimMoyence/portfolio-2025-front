import { ChangeDetectionStrategy, Component, inject, LOCALE_ID, signal } from '@angular/core';
import { valeurEnClair } from '../hypotheses/issue-d-une-hypothese';

const REFUS = {
  impressions: $localize`:@@chiffres.refus.impressions:Indiquez un nombre entier d’impressions.`,
  clics: $localize`:@@chiffres.refus.clics:Indiquez un nombre entier de clics.`,
  position: $localize`:@@chiffres.refus.position:Indiquez la position moyenne, à partir de 1.`,
  comparaison: $localize`:@@chiffres.refus.comparaison:Il ne peut pas y avoir plus de clics que d’impressions.`,
};

const DIAGNOSTICS = [
  {
    nom: $localize`:@@chiffres.a.nom:Peu montrée`,
    conseil: $localize`:@@chiffres.a.conseil:Le contenu ne répond pas à ces recherches\u00a0: reprenez-le avec les mots de vos clients.`,
  },
  {
    nom: $localize`:@@chiffres.b.nom:Montrée mais mal placée`,
    conseil: $localize`:@@chiffres.b.conseil:Le contenu d’abord, le titre ensuite.`,
  },
  {
    nom: $localize`:@@chiffres.c.nom:Bien placée mais peu choisie`,
    conseil: $localize`:@@chiffres.c.conseil:Le titre, puis la description.`,
  },
];

interface Lecture {
  readonly taux: string;
  readonly position: string;
}

const MILLIERS_ANGLAIS = /^\d{1,3}(?:,\d{3})+$/;

const entier = (saisie: string): number => (/^\d+$/.test(saisie) ? Number(saisie) : NaN);

const decimal = (saisie: string): number =>
  /^\d+(?:[.,]\d+)?$/.test(saisie) ? Number(saisie.replace(',', '.')) : 0;

@Component({
  selector: 'app-vos-chiffres',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vos-chiffres.component.html',
  styleUrl: './vos-chiffres.component.scss',
})
export class VosChiffresComponent {
  private readonly langue = inject(LOCALE_ID);
  private readonly format = new Intl.NumberFormat(this.langue, { maximumFractionDigits: 1 });

  protected readonly diagnostics = DIAGNOSTICS;
  protected readonly refus = signal('');
  protected readonly lecture = signal<Lecture | 'jamais-montree' | null>(null);
  protected readonly choix = signal<number | null>(null);

  protected effacer(): void {
    this.refus.set('');
    this.lecture.set(null);
    this.choix.set(null);
  }

  protected lire(...saisies: readonly string[]): void {
    this.effacer();
    const [saisieImpressions, saisieClics, saisiePosition] = saisies.map((saisie) =>
      saisie.replace(/\s/g, ''),
    );
    const impressions = this.nombreEntier(saisieImpressions);
    const clics = this.nombreEntier(saisieClics);
    const position = decimal(saisiePosition);
    const jamaisMontree = impressions === 0 && clics === 0;
    const sansPosition = jamaisMontree || (impressions === 0 && saisiePosition === '');

    if (Number.isNaN(impressions)) {
      this.refus.set(REFUS.impressions);
    } else if (Number.isNaN(clics)) {
      this.refus.set(REFUS.clics);
    } else if (!sansPosition && position < 1) {
      this.refus.set(REFUS.position);
    } else if (clics > impressions) {
      this.refus.set(REFUS.comparaison);
    } else if (jamaisMontree) {
      this.lecture.set('jamais-montree');
    } else {
      this.lecture.set({
        taux: this.tauxDeClic(clics, impressions),
        position: this.format.format(position),
      });
    }
  }

  private nombreEntier(saisie: string): number {
    const enAnglais = this.langue.startsWith('en') && MILLIERS_ANGLAIS.test(saisie);
    return entier(enAnglais ? saisie.replaceAll(',', '') : saisie);
  }

  private tauxDeClic(clics: number, impressions: number): string {
    const arrondi = Math.round((clics * 1000) / impressions) / 10;
    if (arrondi === 0 && clics > 0) {
      const dixieme = valeurEnClair(this.format.format(0.1), '%');
      return $localize`:@@chiffres.moinsDe:moins de ${dixieme}:dixieme:`;
    }
    return valeurEnClair(this.format.format(arrondi), '%');
  }
}
