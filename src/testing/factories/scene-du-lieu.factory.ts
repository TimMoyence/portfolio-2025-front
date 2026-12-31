import type { SceneDuLieu } from '../../app/shared/components/cadre/lieu/scene/contrat-de-la-scene';

export const buildSceneDuLieu = (): jasmine.SpyObj<SceneDuLieu> =>
  jasmine.createSpyObj<SceneDuLieu>('SceneDuLieu', {
    ecrireLeNom: undefined,
    dresserLePodium: undefined,
    reveiller: undefined,
    choisirLaConsigne: undefined,
    consigneSous: null,
    arreter: undefined,
  });
