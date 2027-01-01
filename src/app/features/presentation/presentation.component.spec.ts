import { texteDe as texte } from '../../../testing/texte/textes-dom';
import { phasesDeLaMethode } from '../../shared/offre/socle-et-elan';
import { faqRendue } from '../../../testing/page/faq-rendue';
import { decrirePage } from '../../../testing/page/page-decrite';
import { PresentationComponent } from './presentation.component';

describe('PresentationComponent', () => {
  const { rendu: compiled, composant: component } = decrirePage(PresentationComponent);

  it('VIT2-10 · le titre dit le site pensé avec vous, prouvé avant d être promis', () => {
    const titres = [...compiled().querySelectorAll('h1')].map(texte);

    expect(titres).toEqual(['Votre site, pensé avec vous, prouvé avant d’être promis.']);
  });

  it('VIT2-10 · le repère Méthode nomme les phases de Socle & Élan', () => {
    const methode = [...compiled().querySelectorAll('.reperes > div')].find(
      (repere) => texte(repere.querySelector('dt')) === 'Méthode',
    );

    expect(texte(methode?.querySelector('dd'))).toBe(
      phasesDeLaMethode()
        .map(({ titre }) => titre)
        .join(' · '),
    );
  });

  it('chaque jalon du parcours se lit, dans l ordre', () => {
    expect([...compiled().querySelectorAll('ol.parcours h4')].map(texte)).toEqual(
      component()['frise'].flatMap(({ jalons }) => jalons.map(({ titre }) => titre)),
    );
  });

  it('should render an SSR-safe FAQ with FAQPage microdata', () => {
    faqRendue(compiled(), component()['closing'].faq.items.length);
  });
});
