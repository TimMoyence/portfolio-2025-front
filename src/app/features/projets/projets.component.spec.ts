import { pageMontee } from '../../../testing/page/montage-page';
import { ProjetsComponent } from './projets.component';
import { REALISATIONS } from './realisations.data';

describe('ProjetsComponent', () => {
  const page = pageMontee(ProjetsComponent);

  it('should create', () => {
    expect(page.composant).toBeTruthy();
  });

  it('should render a single hero title (des projets à regarder de près)', () => {
    const headings = page.racine.querySelectorAll('h1');
    expect(headings.length).toBe(1);
    expect(headings[0]?.textContent).toContain('Des projets');
    expect(headings[0]?.textContent).toContain('de près');
  });

  it('chaque réalisation montre sa capture', () => {
    expect(REALISATIONS.filter(({ image }) => !image).map(({ titre }) => titre)).toEqual([]);
    expect(page.racine.querySelectorAll('app-liste-de-projets img').length).toBe(
      REALISATIONS.length,
    );
  });

  it('raconte le défi, ce qui a été construit et le résultat de chaque réalisation', () => {
    expect(
      REALISATIONS.filter(({ recit }) =>
        Object.values(recit).some((valeur) => valeur.trim().length === 0),
      ).map(({ titre }) => titre),
    ).toEqual([]);
  });
});
