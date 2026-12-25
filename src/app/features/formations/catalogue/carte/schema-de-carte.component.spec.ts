import { TestBed } from '@angular/core/testing';
import { SchemaDeCarteComponent } from './schema-de-carte.component';
import { SCHEMAS_DES_CARTES } from './schemas-des-cartes';

const SCHEMAS = Object.entries(SCHEMAS_DES_CARTES);

describe('le schéma d une carte', () => {
  for (const [slug, etapes] of SCHEMAS) {
    it(`${slug} → trois étapes nommées, un dessin chacune, muet pour un lecteur d écran`, () => {
      const fixture = TestBed.createComponent(SchemaDeCarteComponent);
      fixture.componentRef.setInput('etapes', etapes);
      fixture.detectChanges();
      const lues = [...(fixture.nativeElement as HTMLElement).querySelectorAll('li')];

      expect(lues.map((li) => li.textContent?.trim())).toEqual(etapes.map(({ nom }) => nom));
      expect(lues.length).toBe(3);
      expect(lues.map((li) => li.querySelector('path')?.getAttribute('d'))).toEqual(
        etapes.map(({ trace }) => trace),
      );
      expect(lues.every((li) => li.querySelector('svg')?.ariaHidden === 'true')).toBeTrue();
    });
  }

  it('deux formations → jamais le même schéma', () => {
    const lus = SCHEMAS.map(([, etapes]) => etapes.map(({ nom }) => nom).join(' · '));

    expect(new Set(lus).size).toBe(lus.length);
  });
});
