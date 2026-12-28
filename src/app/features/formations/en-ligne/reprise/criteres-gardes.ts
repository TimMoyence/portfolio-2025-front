import ATELIERS_SERVIS from '../../../../../../contrat/ateliers-servis.gen.json';
import type { SlugDAtelier } from '../../../../core/config/formations/formations-en-ligne';
import type { LocaleDuSite } from '../../../../core/config/locale-de-la-page';
import type { EtatsDesCriteres } from './progres';

export type EtatDUnCritere = EtatsDesCriteres[string];

export interface CritereRendu {
  readonly id: string;
  readonly intitule: string;
  readonly etat: EtatDUnCritere;
  readonly citation?: string;
  readonly conseil?: string;
}

export const ETATS_EN_CLAIR: Readonly<Record<EtatDUnCritere, string>> = {
  reussi: $localize`:@@atelier.reussi:Réussi`,
  a_revoir: $localize`:@@atelier.aRevoir:À revoir`,
  a_verifier: $localize`:@@atelier.aVerifier:À vérifier vous-même`,
};

export function criteresGardes(
  slug: SlugDAtelier,
  langue: LocaleDuSite,
  etats: EtatsDesCriteres = {},
): readonly CritereRendu[] {
  return ATELIERS_SERVIS[slug][langue].criteres.flatMap(({ id, intitule }) =>
    id in etats ? [{ id, intitule, etat: etats[id] }] : [],
  );
}
