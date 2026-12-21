import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { setupTestBed } from '../../../testing/setup-test-bed';
import { DansLaVueDirective } from './dans-la-vue.directive';

interface Bords {
  readonly top: number;
  readonly bottom: number;
}

const BAS_DE_L_EN_TETE = 97;
const HAUT_DU_BANDEAU = innerHeight - 100;
const SOUS_LE_BANDEAU = { top: HAUT_DU_BANDEAU + 100, bottom: HAUT_DU_BANDEAU + 140 };

@Component({
  standalone: true,
  imports: [DansLaVueDirective],
  template: `
    <form (submit)="$event.preventDefault()">
      <p class="message" [appDansLaVue]="actif()">Merci de vérifier les champs.</p>
      <button type="submit">Envoyer</button>
    </form>
  `,
})
class HoteDuMessageComponent {
  readonly actif = signal(true);
}

describe('DansLaVueDirective', () => {
  let bords: Map<string, Bords>;
  let defilement: jasmine.Spy;
  const decors: HTMLElement[] = [];

  const poser = (classe: string): void => {
    const decor = document.createElement('div');
    decor.className = classe;
    document.body.append(decor);
    decors.push(decor);
  };

  const rendre = (message: Bords): ComponentFixture<HoteDuMessageComponent> => {
    bords.set('message', message);
    const fixture = TestBed.createComponent(HoteDuMessageComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    setupTestBed({ http: false, imports: [HoteDuMessageComponent] });
    bords = new Map([
      ['asili-nav', { top: 0, bottom: BAS_DE_L_EN_TETE }],
      ['cookie-banner', { top: HAUT_DU_BANDEAU, bottom: HAUT_DU_BANDEAU + 120 }],
    ]);
    spyOn(Element.prototype, 'getBoundingClientRect').and.callFake(function (this: Element) {
      const { top, bottom } = bords.get(this.className) ?? { top: 0, bottom: 0 };
      return DOMRect.fromRect({ y: top, height: bottom - top });
    });
    defilement = spyOn(window, 'scrollBy');
    poser('asili-nav');
    poser('cookie-banner');
  });

  afterEach(() => {
    for (const decor of decors.splice(0)) {
      decor.remove();
    }
  });

  it('message déjà entre l’en-tête et le bandeau → la page ne bouge pas', () => {
    rendre({ top: BAS_DE_L_EN_TETE + 100, bottom: HAUT_DU_BANDEAU - 100 });

    expect(defilement).not.toHaveBeenCalled();
  });

  it('message sous le bandeau → la page monte juste assez, marge comprise', () => {
    rendre(SOUS_LE_BANDEAU);

    expect(defilement).toHaveBeenCalledOnceWith({ top: 140 + 16 });
  });

  it('message plus haut que l’écran → son haut se cale sous l’en-tête', () => {
    rendre({ top: HAUT_DU_BANDEAU + 100, bottom: HAUT_DU_BANDEAU + 2000 });

    expect(defilement).toHaveBeenCalledOnceWith({
      top: HAUT_DU_BANDEAU + 100 - BAS_DE_L_EN_TETE - 16,
    });
  });

  it('message plus haut que l’écran, déjà calé sous l’en-tête → la page ne bouge pas', () => {
    rendre({ top: BAS_DE_L_EN_TETE + 3, bottom: HAUT_DU_BANDEAU + 2000 });

    expect(defilement).not.toHaveBeenCalled();
  });

  it('message caché sous l’en-tête → la page descend jusqu’à lui', () => {
    rendre({ top: 50, bottom: 80 });

    expect(defilement).toHaveBeenCalledOnceWith({ top: 50 - BAS_DE_L_EN_TETE - 16 });
  });

  it('sans bandeau → le bas de la fenêtre sert de plancher', () => {
    decors.pop()?.remove();
    rendre({ top: innerHeight - 10, bottom: innerHeight + 30 });

    expect(defilement).toHaveBeenCalledOnceWith({ top: 30 + 16 });
  });

  it('déclencheur faux → rien ; devenu vrai → la page monte', () => {
    bords.set('message', SOUS_LE_BANDEAU);
    const fixture = TestBed.createComponent(HoteDuMessageComponent);
    fixture.componentInstance.actif.set(false);
    fixture.detectChanges();
    expect(defilement).not.toHaveBeenCalled();

    fixture.componentInstance.actif.set(true);
    fixture.detectChanges();

    expect(defilement).toHaveBeenCalledOnceWith({ top: 140 + 16 });
  });

  it('formulaire renvoyé, message déjà rendu → la page monte de nouveau', () => {
    const fixture = rendre(SOUS_LE_BANDEAU);
    defilement.calls.reset();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();

    expect(defilement).toHaveBeenCalledOnceWith({ top: 140 + 16 });
  });
});
