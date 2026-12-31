import { nomCourtServi } from '../../seo/site-servi';
import { cheminDuCoursEnSeance, COURS_EN_SEANCE } from '../cours-en-seance';
import { cheminDeLaFormation, FORMATIONS_EN_LIGNE } from './formations-en-ligne';

export type FamilleDeFormation = 'digitale' | 'cours';

export const LIENS_DE_LA_FAMILLE: Readonly<Record<FamilleDeFormation, readonly string[]>> = {
  digitale: FORMATIONS_EN_LIGNE.map(({ slug }) => cheminDeLaFormation(slug)),
  cours: COURS_EN_SEANCE.map((slug) => `/${cheminDuCoursEnSeance(slug)}`),
};

function formationsComptees(nombre: number): string {
  return nombre === 1
    ? $localize`:Une seule formation@@formationsCompteesUne:1 formation`
    : $localize`:Plusieurs formations@@formationsCompteesPlusieurs:${nombre}:nombre: formations`;
}

function coursComptes(nombre: number): string {
  return $localize`:Nombre de cours, invariable@@coursComptes:${nombre}:nombre: cours`;
}

export interface EntreeDeFormation {
  readonly titre: string;
  readonly detail: string;
  readonly lien: string;
}

const DETAIL_DE_LA_FAMILLE: Readonly<Record<FamilleDeFormation, string>> = {
  digitale: $localize`:Détail de la formation digitale@@navFormationDigitaleDetail:IA & web pour les pros · ${formationsComptees(LIENS_DE_LA_FAMILLE.digitale.length)}:formations:`,
  cours: $localize`:Détail de la formation cours@@navFormationCoursDetail:BTS CG, en séance · ${coursComptes(LIENS_DE_LA_FAMILLE.cours.length)}:cours:`,
};

export const ENTREES_DE_FORMATION: readonly EntreeDeFormation[] = (
  ['digitale', 'cours'] as const
).map((famille) => {
  const lien = `/formations/${famille}`;
  return { titre: nomCourtServi(lien), detail: DETAIL_DE_LA_FAMILLE[famille], lien };
});
