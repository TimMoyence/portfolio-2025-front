import type { Observable } from 'rxjs';
import type { FormationsPort } from '../../app/core/ports/formations.port';
import { FORMATIONS_PORT } from '../../app/core/ports/formations.port';
import { SlideActivityComponent } from '../../app/shared/slides/session/activite/slide-activity.component';
import { saveIdentity } from '../../cours/runtime/core/participant/identity';
import { createFormationsPortStub } from '../factories/formations/formations.factory';
import { viderLaFileDEnvois } from '../factories/formations/hors-ligne/queue.factory';
import { setupTestBed } from '../setup-test-bed';

export type AccuseDeReponseLibre =
  ReturnType<FormationsPort['enregistrerReponseLibre']> extends Observable<infer A> ? A : never;

export function directDuPilotage(revele: boolean) {
  return {
    pilotage: revele ? { revele: true, saisieFermee: true } : {},
    resultats: null,
    comptesJalon: null,
  };
}

export function preparerLePosteEtudiant(): jasmine.SpyObj<FormationsPort> {
  viderLaFileDEnvois();
  saveIdentity({ prenom: 'Anais', nom: 'Rivet', email: 'anais@example.com' });
  const port = createFormationsPortStub();
  setupTestBed({
    imports: [SlideActivityComponent],
    providers: [{ provide: FORMATIONS_PORT, useValue: port }],
  });
  return port;
}
