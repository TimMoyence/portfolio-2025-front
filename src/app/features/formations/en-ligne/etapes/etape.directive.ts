import { Directive, input } from '@angular/core';
import { fragmentDeLEtape } from './etapes';

@Directive({
  selector: '[appEtape]',
  standalone: true,
  host: {
    '[attr.data-etape]': 'appEtape()',
    '[attr.id]': 'affichee() === null ? ancre() : null',
    '[hidden]': 'affichee() !== null && affichee() !== appEtape()',
  },
})
export class EtapeDirective {
  readonly appEtape = input.required<number>();
  readonly affichee = input.required<number | null>();

  protected ancre(): string {
    return fragmentDeLEtape(this.appEtape());
  }
}
