import { inject, LOCALE_ID, Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'noteDuSite', standalone: true })
export class NoteDuSitePipe implements PipeTransform {
  private readonly format = new Intl.NumberFormat(inject(LOCALE_ID), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  transform(note: `${number}`): string {
    return this.format.format(Number(note));
  }
}
