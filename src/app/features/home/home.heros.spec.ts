import { texteDe as texte } from '../../../testing/texte/textes-dom';
import { pageMontee } from '../../../testing/page/montage-page';
import { HomeComponent } from './home.component';

describe('REC-05 · le héros promet un site qu on trouve', () => {
  describe('l accueil', () => {
    const page = pageMontee(HomeComponent);
    const heros = (): Element => page.racine.querySelector('app-asili-hero') as Element;

    it('REC-05 · kicker, titre et accroche disent la promesse', () => {
      expect(texte(heros().querySelector('.kicker'))).toBe('Création de sites web · Bordeaux');
      expect(texte(heros().querySelector('h1'))).toBe(
        'Votre métier mérite mieux qu’une page qu’on ne trouve pas.',
      );
      expect(texte(heros().querySelector('.lead'))).toBe(
        'Je crée des sites pour artisans, commerces, cabinets et formateurs\u00a0: clairs à lire, faciles à trouver, sur Google comme dans les réponses des IA, avant vos concurrents. Vous parlez de votre métier, je m’occupe du reste.',
      );
    });

    it('REC-05 · deux liens : parler de mon site, voir mes réalisations', () => {
      const liens = [...heros().querySelectorAll('.hero-cta a')].map((lien) => [
        texte(lien),
        lien.getAttribute('href'),
      ]);

      expect(liens).toEqual([
        ['Parler de mon site →', '/contact?besoin=creer'],
        ['Voir mes réalisations', '/projets'],
      ]);
    });

    it('VIT2-01 · NTE-3 · la tête est tout entière au ciel, sans image', () => {
      expect(heros().querySelector('h1')).not.toBeNull();
      expect(heros().querySelector('img')).toBeNull();
    });

    it('REC-05 · ni point clignotant, ni barre défiler, ni piliers ni formats', () => {
      expect(page.racine.querySelector('.live-dot')).toBeNull();
      expect(page.racine.querySelector('.scroll-hint')).toBeNull();
      expect(texte(heros())).not.toMatch(/piliers|formats d.intervention/);
    });
  });
});
