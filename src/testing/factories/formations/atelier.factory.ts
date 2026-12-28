import { of } from 'rxjs';
import type { CorrectionRendueDto, ProgresDUneFormationDto } from '../../../../contrat/types.gen';
import type { AtelierPort } from '../../../app/core/ports/atelier.port';

export const AVIS_RENDU: CorrectionRendueDto = {
  statut: 'corrigee',
  criteres: [
    {
      id: 'source',
      intitule: 'Vous dites quelle preuve un message doit porter pour entrer',
      etat: 'reussi',
      citation: 'un lien vers l’article',
    },
    {
      id: 'rejet',
      intitule: 'Vous dites ce qui est écarté d’office',
      etat: 'a_revoir',
      conseil: 'Nommez un type de message à écarter.',
    },
    { id: 'doute', intitule: 'Vous dites quoi faire en cas de doute', etat: 'a_verifier' },
  ],
  passagesEcartes: [],
};

export function buildProgres(
  surcharge: Partial<ProgresDUneFormationDto> = {},
): ProgresDUneFormationDto {
  return {
    formation: 'prompt-grand-public',
    casRefaits: 0,
    hypotheses: [],
    atelier: { corrections: 0 },
    ...surcharge,
  };
}

export function createAtelierPortStub(): jasmine.SpyObj<AtelierPort> {
  const port = jasmine.createSpyObj<AtelierPort>('AtelierPort', [
    'epreuve',
    'corriger',
    'compter',
    'progres',
  ]);
  port.epreuve.and.returnValue(of({ jeton: 'jeton-d-essai', difficulte: 1 }));
  port.corriger.and.returnValue(of(AVIS_RENDU));
  port.compter.and.returnValue(of(null));
  port.progres.and.returnValue(of([]));
  return port;
}
