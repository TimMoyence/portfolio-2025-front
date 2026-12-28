import { liensAffiches } from '../../../../../testing/dom/catalogue/catalogue-des-formations';
import { saisieDejaPresente } from '../../../../../testing/dom/saisie-deja-presente';
import { createAtelierPortStub } from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort, REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { monterAvecRouteur } from '../../../../../testing/page/montage-page';
import { FormationsListComponent } from '../../catalogue/formations-list.component';

describe('GAB-7 · un texte écrit avant que la page réponde', () => {
  it('reste dans la réponse, compte dans sa longueur et ne demande aucune épreuve', async () => {
    saisieDejaPresente('textarea', REPONSE_VALIDE);
    const port = createAtelierPortStub();
    const atelier = monterAvecLePort(port);
    await atelier.fixture.whenStable();
    atelier.fixture.detectChanges();

    expect(atelier.champ()?.value).toBe(REPONSE_VALIDE);
    expect(atelier.bouton()?.disabled).toBeFalse();
    expect(atelier.texte()).not.toContain('encore');
    expect(port.epreuve).not.toHaveBeenCalled();
  });

  it('reste dans la recherche du catalogue et filtre les cartes', async () => {
    saisieDejaPresente('input', 'valeur acquise');
    const page = monterAvecRouteur(FormationsListComponent);
    await page.whenStable();
    page.detectChanges();
    const racine = page.nativeElement as HTMLElement;

    expect(racine.querySelector<HTMLInputElement>('#recherche-de-formation')?.value).toBe(
      'valeur acquise',
    );
    expect(liensAffiches(racine)).toEqual(['/formations/b2-05-mathematiques-financieres']);
  });
});
