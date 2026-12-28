import {
  buildCurseur,
  buildDuel,
} from '../../../../../testing/factories/formations/hypothese.factory';
import { monterAvecRouteur } from '../../../../../testing/page/montage-page';
import { texteDe } from '../../../../../testing/texte/textes-dom';
import type { Passages } from '../hypotheses/hypothese.model';
import { BilanDesHypothesesComponent } from './bilan-des-hypotheses.component';

const bilanDe = (passages: Passages): string =>
  texteDe(
    monterAvecRouteur(BilanDesHypothesesComponent, {
      hypotheses: [buildDuel(), buildCurseur()],
      passages,
      decisions: {},
    }).nativeElement as HTMLElement,
  );

describe('le bilan se lit dans les réponses du lecteur', () => {
  it('aucune réponse → rien de démenti à annoncer', () => {
    expect(bilanDe({})).toBe('0 hypothèse posée sur 2');
  });

  it('une réponse fausse, puis un refaire juste → l’hypothèse reste démentie', () => {
    expect(bilanDe({ expert: { reponse: [0], essais: [[2]] } })).toBe(
      '1 hypothèse posée sur 2, 1 démentie.',
    );
  });

  it('une réponse à une hypothèse disparue → jamais comptée', () => {
    expect(bilanDe({ disparue: { reponse: [0], essais: [] } })).toBe('0 hypothèse posée sur 2');
  });
});
