import { inject, LOCALE_ID, Pipe, type PipeTransform } from '@angular/core';
import type { Schema } from '../hypothese.model';
import { bornesEnClair, valeurEnClair } from '../issue-d-une-hypothese';
import type { Barre } from './schema.component';

type BarreADessiner = Schema['barres'][number];

const SUR_CENT = { min: 0, max: 100 };

const bornesDe = ({ valeur }: BarreADessiner): readonly string[] =>
  typeof valeur === 'string' ? [valeur] : valeur;

@Pipe({ name: 'barresDuSchema', standalone: true })
export class BarresDuSchemaPipe implements PipeTransform {
  private readonly langue = inject(LOCALE_ID);

  transform(schema: Schema): readonly Barre[] {
    return schema.barres.map((barre) => {
      const { min, max } = barre.sur ? { min: 0, max: barre.sur } : (schema.echelle ?? SUR_CENT);
      const place = (nombre: number): number => ((nombre - min) / (max - min)) * 100;
      const bornes = bornesDe(barre);
      const places = [...(bornes.length === 1 ? [0] : []), ...bornes.map(Number)].map(place);
      return {
        nom: barre.nom,
        valeur: this.valeurDe(barre, schema),
        debut: Math.min(...places),
        fin: Math.max(...places),
        zero: min < 0 ? place(0) : undefined,
      };
    });
  }

  private valeurDe(barre: BarreADessiner, { unite, signe }: Schema): string {
    const nombres = bornesDe(barre).map((borne) => this.enClair(borne, signe));
    const dernier = nombres[nombres.length - 1];
    if (barre.sur) {
      return $localize`:@@schema.sur:${dernier}:nombre: sur ${barre.sur}:total:`;
    }
    const fin = unite ? valeurEnClair(dernier, unite) : dernier;
    return nombres.length === 1 ? fin : bornesEnClair(nombres[0], fin);
  }

  private enClair(nombre: string, signe?: true): string {
    const decimales = nombre.split('.')[1]?.length ?? 0;
    return new Intl.NumberFormat(this.langue, {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
      signDisplay: signe ? 'exceptZero' : 'auto',
    })
      .format(Number(nombre))
      .replace('-', '−');
  }
}
