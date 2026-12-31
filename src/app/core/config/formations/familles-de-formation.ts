import { cheminDuCoursEnSeance, COURS_EN_SEANCE } from '../cours-en-seance';
import { cheminDeLaFormation, FORMATIONS_EN_LIGNE } from './formations-en-ligne';

export type FamilleDeFormation = 'digitale' | 'cours';

export const LIENS_DE_LA_FAMILLE: Readonly<Record<FamilleDeFormation, readonly string[]>> = {
  digitale: FORMATIONS_EN_LIGNE.map(({ slug }) => cheminDeLaFormation(slug)),
  cours: COURS_EN_SEANCE.map((slug) => `/${cheminDuCoursEnSeance(slug)}`),
};
