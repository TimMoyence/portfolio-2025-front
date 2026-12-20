import { TestBed } from '@angular/core/testing';
import { SlideImageComponent } from './slide-image.component';

function rendre(entrees: Readonly<Record<string, unknown>> = {}): HTMLElement {
  const fixture = TestBed.createComponent(SlideImageComponent);
  for (const [nom, valeur] of Object.entries({
    image: '/assets/images/portrait-tim-asili-design.webp',
    imageAlt: 'Diagramme pourquoi',
    title: 'Pourquoi maintenant ?',
    ...entrees,
  })) {
    fixture.componentRef.setInput(nom, valeur);
  }
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.slide-image')!;
}

const classesDesColonnes = (racine: HTMLElement): string[] =>
  [...racine.children].map(({ className }) => className);

describe('SlideImageComponent', () => {
  it('rend l image, son texte de remplacement et le titre', () => {
    const racine = rendre();
    const img = racine.querySelector('img');

    expect(img?.getAttribute('src')).toBe('/assets/images/portrait-tim-asili-design.webp');
    expect(img?.getAttribute('alt')).toBe('Diagramme pourquoi');
    expect(racine.querySelector('h2')?.textContent).toContain('Pourquoi maintenant ?');
  });

  it('place l image avant le contenu, et après lui quand la lecture s inverse', () => {
    expect(classesDesColonnes(rendre())).toEqual(['slide-image__media', 'slide-image__content']);
    expect(classesDesColonnes(rendre({ reverse: true }))).toEqual([
      'slide-image__content',
      'slide-image__media',
    ]);
  });

  for (const reverse of [false, true]) {
    it(`rend chaque paragraphe, chaque élément et la conclusion, lecture inversée : ${reverse}`, () => {
      const racine = rendre({
        reverse,
        paragraphs: ['Premier paragraphe', 'Second paragraphe'],
        items: ['Item un', 'Item deux', 'Item trois'],
        conclusion: 'À retenir',
      });
      const textes = (selecteur: string): (string | undefined)[] =>
        [...racine.querySelectorAll(selecteur)].map(({ textContent }) => textContent?.trim());

      expect(textes('p.slide-image__paragraph')).toEqual([
        'Premier paragraphe',
        'Second paragraphe',
      ]);
      expect(textes('ul.slide-image__items li')).toEqual(['Item un', 'Item deux', 'Item trois']);
      expect(textes('.slide-image__conclusion')).toEqual(['À retenir']);
    });
  }

  for (const [priority, chargement] of [
    [true, 'eager'],
    [false, 'lazy'],
  ] as const) {
    it(`charge l image selon sa priorité : ${chargement}`, () => {
      expect(rendre({ priority }).querySelector('img')?.getAttribute('loading')).toBe(chargement);
    });
  }
});
