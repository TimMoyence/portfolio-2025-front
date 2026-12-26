import { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort } from '../../../../../testing/formations/atelier-monte';
import { etapesMontees } from '../../../../../testing/formations/etapes-montees';
import { rendreLaPolitique } from '../../../../../testing/page/politique-de-confidentialite';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import { VERSIONS_DES_TEXTES_LEGAUX } from '../../../../core/config/textes-legaux';
import { FORMATIONS_EN_LIGNE } from '../../../../core/config/formations/formations-en-ligne';
import { FORMATIONS_A_HYPOTHESES } from '../../../../../testing/formations/formations-a-etudes';

const PROMESSE =
  'Vos réponses aux hypothèses restent dans ce navigateur. Le site compte seulement, sans savoir de qui il s’agit, si une réponse est juste avant et après.';

const suit = (avant: Element | null, apres: Element | null): boolean =>
  avant !== null &&
  apres !== null &&
  (avant.compareDocumentPosition(apres) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('MES-2 · dire ce qui est gardé et compté', () => {
  for (const slug of FORMATIONS_A_HYPOTHESES) {
    it(`${slug} → le Départ porte la phrase, avant « Commencer »`, async () => {
      const montees = await etapesMontees(slug);
      const promesse = montees.etape().querySelector('.depart__note');

      expect(texteDe(promesse)).toBe(PROMESSE);
      expect(suit(promesse, montees.etape().querySelector('a[href*="#etape-2"]'))).toBeTrue();
    });
  }

  it('atelier → OpenAI, puis ce que garde le navigateur, jamais la phrase des hypothèses', () => {
    const texte = monterAvecLePort(createAtelierPortStub()).texte();

    expect(texte).toContain(
      'N’y mettez aucune donnée personnelle. Ce navigateur garde aussi ce résultat, jusqu’à « Tout effacer ».'.replace(
        /« Tout effacer »/,
        '«\u00a0Tout effacer\u00a0»',
      ),
    );
    expect(texte).not.toMatch(/Vos réponses .*restent dans ce navigateur/);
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
