import { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort } from '../../../../../testing/formations/atelier-monte';
import { etapesMontees } from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import { poserDansLaPage } from '../../../../../testing/formations/repondre-dans-la-page';
import { rendreLaPolitique } from '../../../../../testing/page/politique-de-confidentialite';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { VERSIONS_DES_TEXTES_LEGAUX } from '../../../../core/config/textes-legaux';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const PROMESSE =
  'Vos réponses restent dans ce navigateur. Le site compte seulement, sans savoir de qui il s’agit, si une réponse est juste avant et après.';

const suit = (avant: Element | null, apres: Element | null): boolean =>
  avant !== null &&
  apres !== null &&
  (avant.compareDocumentPosition(apres) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('MES-2 · dire ce qui est gardé et compté', () => {
  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → chaque hypothèse sans réponse porte la phrase, avant son bouton`, async () => {
      const { page } = await etapesMontees(slug, '/#etape-4');
      const hypotheses = [...page.querySelectorAll('.hypothese')];

      expect(hypotheses.length).toBe(hypothesesDe(slug).length);
      for (const hypothese of hypotheses) {
        const promesse = hypothese.querySelector('.hypothese__promesse');

        expect(texteDe(promesse)).toBe(PROMESSE);
        expect(suit(promesse, hypothese.querySelector('.hypothese__valider'))).toBeTrue();
      }
    });
  }

  it('hypothèse répondue → la phrase laisse la place au résultat', async () => {
    const montees = await etapesMontees('prompt-grand-public', '/#etape-2');
    await poserDansLaPage(montees, hypothesesDe('prompt-grand-public')[0], 'faux');

    expect(montees.etape().querySelector('.hypothese__promesse')).toBeNull();
  });

  it('atelier → OpenAI, puis ce que garde le navigateur, jamais la phrase des hypothèses', () => {
    const texte = monterAvecLePort(createAtelierPortStub()).texte();

    expect(texte).toContain(
      'N’y mettez aucune donnée personnelle. Ce navigateur garde aussi ce résultat, jusqu’à « Tout effacer ».'.replace(
        /« Tout effacer »/,
        '«\u00a0Tout effacer\u00a0»',
      ),
    );
    expect(texte).not.toContain('Vos réponses restent dans ce navigateur');
  });

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug} → jamais « rien n’est envoyé »`, async () => {
      const { page } = await etapesMontees(slug);

      expect(texteDe(page)).not.toMatch(/rien n.est envoy/i);
    });
  }

  it('politique → les compteurs anonymes, la progression gardée, et une version neuve', () => {
    const politique = rendreLaPolitique();
    const mesure = [...politique.querySelectorAll('#collecte li')]
      .map(texteDe)
      .find((point) => point.includes('ne collecte aucune statistique'));
    const progression = textes(politique, '#cookies li').find((point) =>
      point.startsWith('Progression des formations'),
    );

    expect(mesure).toContain(
      'Seule exception\u00a0: les formations comptent, par jour et par question, les cas refaits et les réponses justes avant et après, sans savoir de qui il s’agit.',
    );
    expect(progression).toContain('jamais le texte de vos ateliers');
    expect(progression).toContain('jusqu’à «\u00a0Tout effacer\u00a0»');
    expect(VERSIONS_DES_TEXTES_LEGAUX.confidentialite >= '2026-12-25').toBeTrue();
  });
});
