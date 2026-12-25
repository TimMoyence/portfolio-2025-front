import type {
  PublicDeFormation,
  SlugDeFormation,
} from '../../../../core/config/formations/formations-en-ligne';

export const TITRES: Readonly<Record<SlugDeFormation, string>> = {
  'prompt-grand-public': $localize`:@@gp.titre:Ce qui marche vraiment dans un prompt, au quotidien`,
  'prompt-decideurs': $localize`:@@dec.titre:Ce qui marche vraiment dans un prompt, pour décider`,
  'prompt-developpeurs': $localize`:@@dev.titre:Ce qui marche vraiment dans un prompt, avec un agent de code`,
  'automatiser-avec-ia': $localize`:@@automatiser.titre:Automatiser une tâche sans perdre la main`,
  'audit-seo-diy': $localize`:@@trouve.titre:Votre site est-il trouvé\u00a0?`,
  'prouver-son-code-avec-une-ia': $localize`:@@prouver.titre:Faire prouver son code à une IA`,
  'ia-contredit-ia-decideurs': $localize`:@@icd.dec.titre:L’IA qui contredit l’IA, avant de décider`,
  'ia-contredit-ia-developpeurs': $localize`:@@icd.dev.titre:L’IA qui contredit l’IA, dans une revue de code`,
};

export const FORMATIONS_A_HYPOTHESES: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'prompt-decideurs',
  'prompt-developpeurs',
  'ia-contredit-ia-decideurs',
  'ia-contredit-ia-developpeurs',
];

export const PUBLICS: Readonly<Record<PublicDeFormation, string>> = {
  'grand-public': $localize`:@@formations.parcours.grand-public:Grand public`,
  decideurs: $localize`:@@formations.parcours.decideurs:Décideurs`,
  developpeurs: $localize`:@@formations.parcours.developpeurs:Développeurs`,
};

export const autresPublics = (
  exclu: PublicDeFormation,
): readonly { readonly id: string; readonly nom: string }[] =>
  Object.entries(PUBLICS)
    .filter(([id]) => id !== exclu)
    .map(([id, nom]) => ({ id, nom }));
