import { Subject } from 'rxjs';
import type { CorrectionRendueDto } from '../../../../../../contrat/types.gen';
import {
  AVIS_RENDU,
  createAtelierPortStub,
} from '../../../../../testing/factories/formations/atelier.factory';
import { monterAvecLePort, REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import { textes } from '../../../../../testing/texte/textes-dom';

const LONGUEURS: readonly (readonly [string, string, boolean, string | null])[] = [
  ['rien', '', true, 'encore 40 caractères'],
  ['des blancs seuls', ' '.repeat(50), true, 'encore 40 caractères'],
  ['39 caractères', 'a'.repeat(39), true, 'encore 1 caractère'],
  ['40 caractères', 'a'.repeat(40), false, null],
  ['40 émojis', '😀'.repeat(40), false, null],
  ['2 000 caractères', 'a'.repeat(2000), false, null],
  ['2 000 caractères entre deux blancs', ` ${'a'.repeat(2000)}\n`, false, null],
  ['2 001 caractères', 'a'.repeat(2001), true, '1 caractère de trop'],
  ['2 003 caractères', 'a'.repeat(2003), true, '3 caractères de trop'],
];

async function atelierCorrige() {
  const port = createAtelierPortStub();
  const atelier = monterAvecLePort(port);
  atelier.ecrire(REPONSE_VALIDE);
  await atelier.envoyerJusquALAvis();
  return { port, atelier };
}

describe('GAB-3 · la réponse du lecteur et son avis', () => {
  for (const [cas, reponse, inactif, message] of LONGUEURS) {
    it(`${cas} → bouton ${inactif ? 'inactif' : 'actif'}, ${message ?? 'sans rappel de longueur'}`, () => {
      const atelier = monterAvecLePort(createAtelierPortStub());

      atelier.ecrire(reponse);

      expect(atelier.bouton()?.disabled).toBe(inactif);
      expect(
        /encore \d{1,4} caractères?|\d{1,4} caractères? de trop/.exec(atelier.texte())?.[0] ?? null,
      ).toBe(message);
      expect(atelier.champ()?.value).toBe(reponse);
    });
  }

  it('rend un critère par ligne, dans l’ordre de la grille, avec sa citation, son conseil ou la relecture', async () => {
    const { port, atelier } = await atelierCorrige();

    expect(textes(atelier.racine, '.avis__critere')).toEqual([
      'Réussi Vous dites quelle preuve un message doit porter pour entrer Vous écrivez\u00a0: «\u00a0un lien vers l’article\u00a0»',
      'À revoir Vous dites ce qui est écarté d’office Nommez un type de message à écarter.',
      'À vérifier vous-même Vous dites quoi faire en cas de doute Le correcteur n’a pas trouvé de preuve nette\u00a0: relisez ce point avec le corrigé.',
    ]);
    expect(port.corriger).toHaveBeenCalledOnceWith(
      'automatiser-avec-ia',
      jasmine.objectContaining({ langue: 'fr', reponse: REPONSE_VALIDE, website: '' }),
    );
  });

  it('verrouille le champ et le bouton pendant l’envoi : un second clic n’envoie rien', async () => {
    const port = createAtelierPortStub();
    const avis = new Subject<CorrectionRendueDto>();
    port.corriger.and.returnValue(avis);
    const atelier = monterAvecLePort(port);

    atelier.ecrire(REPONSE_VALIDE);
    atelier.envoyer();
    atelier.envoyer();
    await atelier.jusqua(() => port.corriger.calls.count() > 0);

    expect(atelier.bouton()?.disabled).toBeTrue();
    expect(atelier.champ()?.readOnly).toBeTrue();
    atelier.racine.querySelector('form')?.dispatchEvent(new Event('submit'));
    expect(port.corriger).toHaveBeenCalledTimes(1);

    avis.next(AVIS_RENDU);
    avis.complete();
    await atelier.jusqua(() => atelier.bouton()?.disabled === false);
    expect(atelier.champ()?.readOnly).toBeFalse();
    expect(port.corriger).toHaveBeenCalledTimes(1);
  });

  it('remplace l’avis précédent par le nouveau', async () => {
    const { port, atelier } = await atelierCorrige();
    const second = new Subject<CorrectionRendueDto>();
    port.corriger.and.returnValue(second);

    atelier.envoyer();
    await atelier.jusqua(() => port.corriger.calls.count() === 2);
    second.next({
      statut: 'corrigee',
      passagesEcartes: [],
      criteres: [{ id: 'source', intitule: 'Une preuve', etat: 'a_revoir', conseil: 'Citez-la.' }],
    });
    second.complete();
    await atelier.jusqua(() => atelier.texte().includes('Citez-la.'));

    expect(textes(atelier.racine, '.avis__critere')).toEqual(['À revoir Une preuve Citez-la.']);
  });
});
