import type { SlugDeFormation } from '../../../core/config/formations-en-ligne';

export const PUBLICS = {
  'grand-public': $localize`:@@formations.parcours.grand-public:Grand public`,
  decideurs: $localize`:@@formations.parcours.decideurs:Décideurs`,
  developpeurs: $localize`:@@formations.parcours.developpeurs:Développeurs`,
} as const;

export const NIVEAUX: readonly { readonly slug: SlugDeFormation; readonly nom: string }[] = [
  { slug: 'prompt-grand-public', nom: PUBLICS['grand-public'] },
  { slug: 'prompt-decideurs', nom: PUBLICS.decideurs },
  { slug: 'prompt-developpeurs', nom: PUBLICS.developpeurs },
];
