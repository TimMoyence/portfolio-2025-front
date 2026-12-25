import { environment } from '../../../../environments/environment';
import { AVIS_RENDU, buildProgres } from '../../../../testing/factories/formations/atelier.factory';
import { bancAdaptateurHttp } from '../../../../testing/http/http-attendu';
import { AtelierHttpAdapter } from './atelier-http.adapter';

const ATELIER = `${environment.apiBaseUrl}/ateliers/automatiser-avec-ia`;
const DEMANDE = { langue: 'fr', reponse: 'a'.repeat(40) } as const;

describe('AtelierHttpAdapter', () => {
  const banc = bancAdaptateurHttp(AtelierHttpAdapter);

  it('lit l’épreuve de l’atelier demandé', () => {
    const recues: unknown[] = [];
    banc.adapter.epreuve('automatiser-avec-ia').subscribe((epreuve) => recues.push(epreuve));

    banc.httpMock.expectOne(`${ATELIER}/epreuve`).flush({ jeton: 'jeton', difficulte: 15 });

    expect(recues).toEqual([{ jeton: 'jeton', difficulte: 15 }]);
  });

  for (const servie of [AVIS_RENDU, { statut: 'indisponible' }]) {
    it(`envoie la réponse et rend la correction « ${servie.statut} » servie`, () => {
      const recues: unknown[] = [];
      banc.adapter
        .corriger('automatiser-avec-ia', DEMANDE)
        .subscribe((correction) => recues.push(correction));

      const requete = banc.httpMock.expectOne(`${ATELIER}/corrections`);
      expect(requete.request.method).toBe('POST');
      expect(requete.request.body).toEqual(DEMANDE);
      requete.flush(servie);

      expect(recues).toEqual([servie]);
    });
  }

  it('envoie un cas refait : la question et deux oui ou non, rien d’autre', () => {
    const casRefait = { question: 'expert', avant: false, apres: true } as const;
    banc.adapter.compter('prompt-grand-public', casRefait).subscribe();

    const requete = banc.httpMock.expectOne(
      `${environment.apiBaseUrl}/ateliers/prompt-grand-public/progres`,
    );
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual(casRefait);
    requete.flush(null, { status: 204, statusText: 'No Content' });
  });

  for (const [cas, servi, attendu] of [
    ['suit le contrat → lu', [buildProgres()], 'lu'],
    ['part à 101 → refusé', [buildProgres({ casRefaits: 1, avant: 101 })], 'refusé'],
  ] as const) {
    it(`progrès des formations : ${cas}`, () => {
      const recus: unknown[] = [];
      banc.adapter.progres().subscribe({
        next: (progres) => recus.push(progres),
        error: () => recus.push('refusé'),
      });

      banc.httpMock.expectOne(`${environment.apiBaseUrl}/ateliers/progres`).flush([...servi]);

      expect(recus).toEqual([attendu === 'lu' ? [...servi] : attendu]);
    });
  }

  it('refuse une correction qui ne suit pas le contrat', () => {
    const erreurs: unknown[] = [];
    banc.adapter
      .corriger('automatiser-avec-ia', DEMANDE)
      .subscribe({ error: (erreur) => erreurs.push(erreur) });

    banc.httpMock.expectOne(`${ATELIER}/corrections`).flush({ statut: 'corrigee' });

    expect(erreurs.length).toBe(1);
  });
});
