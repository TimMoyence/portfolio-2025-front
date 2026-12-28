import {
  buildBilanDeSeance,
  buildQuestionDuBilan,
} from '../../../../testing/factories/formations/formations.factory';
import { rubriquesDuBilan } from './bilan';

describe('rubriquesDuBilan', () => {
  it('range à revoir d abord et tait les rubriques vides', () => {
    const question = buildQuestionDuBilan();

    expect(
      rubriquesDuBilan(buildBilanDeSeance({ acquis: [question], aRevoir: [question] })).map(
        ({ marque, titre }) => [marque, titre],
      ),
    ).toEqual([
      ['bilan-a-revoir', 'À revoir'],
      ['bilan-acquis', 'Acquis'],
    ]);
  });

  it('n écrit que les lignes servies', () => {
    const [rubrique] = rubriquesDuBilan(
      buildBilanDeSeance({ aRevoir: [buildQuestionDuBilan({ calcul: '1,1 × 1,2 = 1,32' })] }),
    );

    expect(rubrique.questions[0].lignes).toEqual([
      { libelle: 'Explication\u00a0:', texte: '1,1 × 1,2 = 1,32' },
    ]);
  });
});
