import { TestBed } from '@angular/core/testing';
import { buildVisualCourse } from '../../../../../../testing/factories/formations/formation-catalogue.factory';
import { buildVisualChartSlide } from '../../../../../../testing/factories/formations/visual-slide.factory';
import { GRAPHIQUE_MARGE_BRUTE } from '../../../../../../testing/fixtures/graphique-marge-brute';
import { setupTestBed } from '../../../../../../testing/setup-test-bed';
import { textes } from '../../../../../../testing/texte/textes-dom';
import { zCoursPublicCatalogueResponseDto as catalogueServi } from '../../../../../../../contrat/zod.gen';
import { SlideActivityComponent } from '../../../session/activite/slide-activity.component';

const G1 = {
  ...GRAPHIQUE_MARGE_BRUTE,
  reading: 'La marge brute passe de 285 000 € à 291 000 € : +6 000 € en trois ans, soit +2,1 %.',
  description: 'Diagramme en barres à partir de zéro : quatre barres presque égales.',
};

describe('Graphique v2 servi par le catalogue (F13, intégration)', () => {
  it('rend G1 depuis la réponse de /formations/catalogue/:slug lue par le contrat du front', () => {
    setupTestBed({ router: true, imports: [SlideActivityComponent] });
    const reponse: unknown = JSON.parse(
      JSON.stringify(buildVisualCourse({ ecrans: [buildVisualChartSlide(G1)] })),
    );
    const [ecran] = catalogueServi.parse(reponse).ecrans;

    const fixture = TestBed.createComponent(SlideActivityComponent);
    fixture.componentRef.setInput('slide', ecran);
    fixture.componentRef.setInput('apercu', true);
    fixture.componentRef.setInput('prioritaire', true);
    fixture.detectChanges();

    const graphique = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      'app-slide-chart',
    );
    expect(graphique).not.toBeNull();
    expect(textes(graphique!, 'h2')).toEqual([G1.title]);
    expect(textes(graphique!, '[data-testid="slide-chart-graduation"]')).toEqual([
      '300\u202f000',
      '250\u202f000',
      '200\u202f000',
      '150\u202f000',
      '100\u202f000',
      '50\u202f000',
      '0',
    ]);
    expect(
      Array.from(graphique!.querySelectorAll<HTMLElement>('.slide-chart__bar')).map((barre) =>
        barre.style.getPropertyValue('--hauteur'),
      ),
    ).toEqual(['95%', '96%', '96.6%', '97%']);
    expect(textes(graphique!, '[data-testid="slide-chart-description"]')).toEqual([G1.description]);
    expect(textes(graphique!, '.slide-chart__data summary')).toEqual(['Voir les données']);
    expect(textes(graphique!, '.slide-chart__data tbody td')).toEqual([
      '285\u202f000',
      '288\u202f000',
      '289\u202f800',
      '291\u202f000',
    ]);
  });
});
