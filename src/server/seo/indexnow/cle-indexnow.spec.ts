import {
  buildRequeteExpress,
  createReponseExpressStub,
} from '../../../testing/factories/serveur/express.factory';
import { CHEMIN_DE_LA_CLE_INDEXNOW, servirLaCleIndexNow } from './cle-indexnow';

describe('IDX-3 · clé IndexNow', () => {
  const CLE = 'c64276714c15e4989fdcc24675e230f9';

  it('est à la racine du site, sous son propre nom', () => {
    expect(CHEMIN_DE_LA_CLE_INDEXNOW).toBe(`/${CLE}.txt`);
  });

  it('est servie en texte, sans rien autour', () => {
    const reponse = createReponseExpressStub();

    servirLaCleIndexNow(buildRequeteExpress(), reponse.express);

    expect(reponse.statut).toBe(200);
    expect(reponse.type).toBe('text/plain');
    expect(reponse.corps).toBe(CLE);
  });
});
