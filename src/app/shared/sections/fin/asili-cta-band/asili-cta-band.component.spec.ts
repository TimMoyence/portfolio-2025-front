import {
  decrireRenduServeur,
  decrireSectionAsili,
} from '../../../../../testing/page/section-asili';
import { AsiliCtaBandComponent, type AsiliCta } from './asili-cta-band.component';

const APPEL: AsiliCta = {
  title: 'Et si on clarifiait, ensemble, avant de construire ?',
  lead: 'Décrivez votre contexte.',
  actions: [
    { libelle: 'Démarrer', lien: '/contact' },
    { libelle: 'Explorer', lien: '/projets' },
  ],
};

describe('AsiliCtaBandComponent', () => {
  const monter = decrireSectionAsili(AsiliCtaBandComponent, { contenu: APPEL });

  const rendre = (contenu: AsiliCta): HTMLElement => {
    const fixture = monter('browser', { contenu });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('dit son titre en h2, son accroche, puis ses liens dans l ordre', () => {
    const hote = rendre(APPEL);

    expect(hote.querySelector('h2')?.textContent).toBe(APPEL.title);
    expect(hote.querySelector('.cta-lead')?.textContent).toBe(APPEL.lead);
    expect(
      [...hote.querySelectorAll('a')].map((lien) => [lien.textContent, lien.getAttribute('href')]),
    ).toEqual([
      ['Démarrer', '/contact'],
      ['Explorer', '/projets'],
    ]);
  });

  it('sans accroche, ne laisse aucun paragraphe vide', () => {
    expect(rendre({ title: APPEL.title, actions: APPEL.actions }).querySelector('p')).toBeNull();
  });

  decrireRenduServeur(monter, (hote) => {
    expect(hote.querySelector('h2')?.textContent).toBe(APPEL.title);
  });
});
