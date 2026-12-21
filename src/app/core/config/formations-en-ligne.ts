import type ATELIERS_SERVIS from '../../../../contrat/ateliers-servis.gen.json';

interface FormationDuSite {
  readonly slug: keyof typeof ATELIERS_SERVIS;
  readonly dureeEnMinutes: number;
  readonly relueLe: string;
}

const FORMATIONS = [
  { slug: 'prompt-grand-public', dureeEnMinutes: 25, relueLe: '2026-12-20' },
  { slug: 'automatiser-avec-ia', dureeEnMinutes: 25, relueLe: '2026-12-19' },
  { slug: 'prompt-decideurs', dureeEnMinutes: 25, relueLe: '2026-12-20' },
  { slug: 'audit-seo-diy', dureeEnMinutes: 20, relueLe: '2026-12-19' },
  { slug: 'prompt-developpeurs', dureeEnMinutes: 20, relueLe: '2026-12-20' },
  { slug: 'prouver-son-code-avec-une-ia', dureeEnMinutes: 30, relueLe: '2026-12-19' },
] as const satisfies readonly FormationDuSite[];

export type SlugDeFormation = (typeof FORMATIONS)[number]['slug'];

export interface FormationEnLigne extends FormationDuSite {
  readonly slug: SlugDeFormation;
}

export const FORMATIONS_EN_LIGNE: readonly FormationEnLigne[] = FORMATIONS;

export function cheminDeLaFormation(slug: SlugDeFormation): string {
  return `/formations/${slug}`;
}

export function formationEnLigne(slug: SlugDeFormation): FormationEnLigne {
  const formation = FORMATIONS_EN_LIGNE.find((candidate) => candidate.slug === slug);
  if (formation === undefined) {
    throw new Error(`${slug} : formation absente du site`);
  }
  return formation;
}

export function dureeDeLaFormation(slug: SlugDeFormation): string {
  return `${formationEnLigne(slug).dureeEnMinutes} min`;
}
