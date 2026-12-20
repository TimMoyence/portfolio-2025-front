import type ATELIERS_SERVIS from '../../../../contrat/ateliers-servis.gen.json';

export type SlugDeFormation = keyof typeof ATELIERS_SERVIS;

export interface FormationEnLigne {
  readonly slug: SlugDeFormation;
  readonly dureeEnMinutes: number;
  readonly relueLe: string;
}

export const FORMATIONS_EN_LIGNE: readonly FormationEnLigne[] = [
  { slug: 'prompt-grand-public', dureeEnMinutes: 25, relueLe: '2026-12-20' },
  { slug: 'automatiser-avec-ia', dureeEnMinutes: 25, relueLe: '2026-12-19' },
  { slug: 'prompt-decideurs', dureeEnMinutes: 25, relueLe: '2026-12-20' },
  { slug: 'audit-seo-diy', dureeEnMinutes: 20, relueLe: '2026-12-19' },
  { slug: 'prompt-developpeurs', dureeEnMinutes: 20, relueLe: '2026-12-20' },
  { slug: 'prouver-son-code-avec-une-ia', dureeEnMinutes: 30, relueLe: '2026-12-19' },
];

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
