import type { ComponentFixture } from '@angular/core/testing';
import {
  carteDuLien,
  liensAffiches,
  saisir,
} from '../../../../testing/dom/catalogue/catalogue-des-formations';
import { montagePage } from '../../../../testing/page/montage-page';
import { texteDe, textes } from '../../../../testing/texte/textes-dom';
import { cheminDuCoursEnSeance, dureeDuCoursEnSeance } from '../../../core/config/cours-en-seance';
import type { FamilleDeFormation } from '../../../core/config/formations/familles-de-formation';
import { FormationsListComponent } from './formations-list.component';
import { FORMATIONS } from './formations-list.data';

const B1_05 = 'b1-05-logique-conditions';
const B1_09 = 'b1-09-emprunter';
const B2_05 = 'b2-05-mathematiques-financieres';

const racineDe = (fixture: ComponentFixture<FormationsListComponent>): HTMLElement =>
  fixture.nativeElement as HTMLElement;

describe('ESS-2 · un cours, une ligne', () => {
  const page = montagePage(FormationsListComponent);
  const racine = (): HTMLElement => racineDe(page());

  it('B1-05 → titre, durée, programme fermé, « Rejoindre avec un code »', () => {
    const lien = `/${cheminDuCoursEnSeance(B1_05)}`;
    const cours = FORMATIONS.find((carte) => carte.link === lien);
    const carte = carteDuLien(racine(), lien);

    expect(textes(carte, 'h3, .f-ligne, summary, a')).toEqual([
      cours?.title ?? 'cours absent',
      dureeDuCoursEnSeance(B1_05),
      'Le programme',
      'Rejoindre avec un code',
    ]);
    expect(dureeDuCoursEnSeance(B1_05)).toBe('2 h 00');
    expect(carte.querySelector('details')?.open).toBeFalse();
    expect(textes(carte, 'details p')).toEqual([cours?.description ?? 'programme absent']);
  });

  it('aucune ligne de cours ne répète le diplôme, le prix ou le format', () => {
    const lignes = textes(racine(), '.formation--live');

    expect(lignes.length).toBeGreaterThan(0);
    expect(
      lignes.filter((ligne) => /Cours interactif|Gratuit|Slides|Consulter/iu.test(ligne)),
    ).toEqual([]);
  });

  it('« amortissement » → B1-09 et B2-05, programmes ouverts', () => {
    saisir(page(), 'amortissement');

    expect(liensAffiches(racine())).toEqual(
      [B1_09, B2_05].map((slug) => `/${cheminDuCoursEnSeance(slug)}`),
    );
    expect(Array.from(racine().querySelectorAll('details'), ({ open }) => open)).toEqual([
      true,
      true,
    ]);
  });
});

for (const [famille, attendu] of [
  [undefined, 1],
  ['digitale', 1],
  ['cours', 0],
] as readonly (readonly [FamilleDeFormation | undefined, number])[]) {
  describe(`ESS-2 · « gratuit », famille ${famille ?? 'toutes'}`, () => {
    const page = montagePage(FormationsListComponent, {
      avantRendu: (fixture) => fixture.componentRef.setInput('famille', famille),
    });

    it(`écrit ${attendu} fois, dans l’en-tête seulement`, () => {
      const racine = racineDe(page());

      expect(texteDe(racine).match(/gratuit/giu) ?? []).toHaveSize(attendu);
      expect(
        texteDe(racine.querySelector('app-asili-hero p')).match(/gratuit/giu) ?? [],
      ).toHaveSize(attendu);
    });
  });
}
