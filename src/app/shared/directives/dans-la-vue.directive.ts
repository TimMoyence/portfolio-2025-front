import {
  afterNextRender,
  booleanAttribute,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  Renderer2,
} from '@angular/core';

const MARGE = 16;

const bordDe = (document: Document, selecteur: string, bord: 'top' | 'bottom'): number | null => {
  const bords = [...document.querySelectorAll(selecteur)].map(
    (element) => element.getBoundingClientRect()[bord],
  );
  return bords.length === 0 ? null : Math.max(...bords);
};

function amenerDansLaVue(cible: HTMLElement): void {
  const fenetre = cible.ownerDocument.defaultView;
  if (fenetre === null) {
    return;
  }
  const plafond = bordDe(cible.ownerDocument, '.asili-nav, app-repere', 'bottom') ?? 0;
  const plancher = bordDe(cible.ownerDocument, '.cookie-banner', 'top') ?? fenetre.innerHeight;
  const { top, bottom } = cible.getBoundingClientRect();
  if (top >= plafond && bottom <= plancher) {
    return;
  }
  const versLeHaut = top - plafond - MARGE;
  const decalage =
    top < plafond ? versLeHaut : Math.max(0, Math.min(bottom - plancher + MARGE, versLeHaut));
  if (decalage !== 0) {
    fenetre.scrollBy({ top: decalage });
  }
}

@Directive({
  selector: '[appDansLaVue]',
  standalone: true,
})
export class DansLaVueDirective {
  readonly appDansLaVue = input(true, { transform: booleanAttribute });

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const injecteur = inject(Injector);
    const rendu = inject(Renderer2);
    const destruction = inject(DestroyRef);
    const montrer = (): void => {
      if (this.appDansLaVue()) {
        afterNextRender(() => amenerDansLaVue(hote), { injector: injecteur });
      }
    };
    effect(montrer);
    afterNextRender(() => {
      const formulaire = hote.closest('form');
      if (formulaire) {
        destruction.onDestroy(rendu.listen(formulaire, 'submit', montrer));
      }
    });
  }
}
