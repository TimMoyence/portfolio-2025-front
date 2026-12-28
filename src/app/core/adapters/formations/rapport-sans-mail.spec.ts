import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { buildRapportSeance } from '../../../../testing/factories/formations/formations.factory';
import { setupTestBed } from '../../../../testing/setup-test-bed';
import { FormationsHttpAdapter } from './formations-http.adapter';

describe('FMT-4 · le rapport se lit tant qu’aucun mail n’est dû', () => {
  for (const syntheseParMail of [null, 'en-attente', 'envoyee', 'non-partie']) {
    it(`accepte l’état du mail ${String(syntheseParMail)}`, () => {
      setupTestBed({ providers: [FormationsHttpAdapter] });
      const lus: unknown[] = [];
      const echecs: unknown[] = [];
      const servi = { ...buildRapportSeance(), syntheseParMail };

      TestBed.inject(FormationsHttpAdapter)
        .lireResultats('S-1')
        .subscribe({ next: (lu) => lus.push(lu), error: (erreur) => echecs.push(erreur) });
      TestBed.inject(HttpTestingController)
        .expectOne(({ url }) => url.endsWith('/sessions/S-1/results'))
        .flush(servi);

      expect(echecs).toEqual([]);
      expect(lus).toEqual([jasmine.objectContaining({ syntheseParMail })]);
    });
  }
});
