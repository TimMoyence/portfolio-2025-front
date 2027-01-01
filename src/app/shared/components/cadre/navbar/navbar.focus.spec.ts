import { navbarMontee } from '../../../../../testing/page/navbar-montee';

describe('LIEU-7 · refermer le menu rend le focus à son bouton', () => {
  const navbar = navbarMontee();

  const bouton = (): HTMLButtonElement =>
    navbar.racine.querySelector('.asili-burger') as HTMLButtonElement;

  beforeEach(() => {
    document.body.append(navbar.racine);
    bouton().style.display = 'block';
    bouton().click();
  });

  afterEach(() => navbar.racine.remove());

  it('LIEU-7 · « Fermer » rend le focus, même si le clic ne le donne pas', () => {
    (navbar.racine.querySelector('[data-menu] a') as HTMLElement).focus();
    bouton().click();

    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bouton());
  });
});
