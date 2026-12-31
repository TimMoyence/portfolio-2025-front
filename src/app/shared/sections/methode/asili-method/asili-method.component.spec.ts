import { texteDe as texte } from '../../../../../testing/texte/textes-dom';
import {
  decrireRenduServeur,
  decrireSectionAsili,
} from '../../../../../testing/page/section-asili';
import { AsiliMethodComponent, type AsiliMethodStep } from './asili-method.component';

const ETAPES: readonly AsiliMethodStep[] = [
  { title: 'Cadrer', desc: 'On fixe la date.', duree: 'jours 1-2', livrable: 'Le carnet' },
  { title: 'Faire durer', desc: 'L’outil grandit avec vous.' },
];

describe('AsiliMethodComponent', () => {
  const monter = decrireSectionAsili(AsiliMethodComponent, { steps: ETAPES });

  it('déroule les étapes, avec durée et livrable quand ils existent', () => {
    const fixture = monter();
    fixture.detectChanges();
    const etapes = [...(fixture.nativeElement as HTMLElement).querySelectorAll('ol > li')];

    expect(
      etapes.map((etape) => [
        texte(etape.querySelector('h3')),
        texte(etape.querySelector('.duree')),
        etape.querySelector('.livrable') !== null,
      ]),
    ).toEqual([
      ['Cadrer', 'jours 1-2', true],
      ['Faire durer', '', false],
    ]);
  });

  decrireRenduServeur(monter, (hote) => {
    expect(hote.querySelectorAll('ol > li').length).toBe(ETAPES.length);
  });
});
