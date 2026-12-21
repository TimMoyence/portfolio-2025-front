import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import type { LocaleDuSite } from '../../../core/config/locale-de-la-page';
import { buildRecitDuMatin } from '../../../../testing/factories/article.factory';
import { rendreLaFiche } from '../../../../testing/page/edition-rendue';
import { texteDe } from '../../../../testing/texte/textes-dom';

describe('SEO-4 · la citation du récit prend les guillemets de la langue de la page', () => {
  beforeAll(() => registerLocaleData(localeFr));

  const citationRendue = (locale: LocaleDuSite, texte: string): string => {
    const sections = buildRecitDuMatin().sections.map((section) =>
      section.kind === 'citation' ? { ...section, texte } : section,
    );
    const page = rendreLaFiche(buildRecitDuMatin({ locale, sections }), locale);
    return texteDe(page.querySelector('#recit-citation em'));
  };

  it('SEO-4 · guillemets anglais en anglais', () => {
    expect(citationRendue('en', 'An agent is judged on its worst day.')).toBe(
      '“An agent is judged on its worst day.”',
    );
  });

  it('SEO-4 · guillemets français en français', () => {
    expect(citationRendue('fr', 'Un agent se juge sur son pire jour.')).toBe(
      '«\u00a0Un agent se juge sur son pire jour.\u00a0»',
    );
  });
});
