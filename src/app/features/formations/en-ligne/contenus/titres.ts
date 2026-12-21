import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';

export const TITRES: Readonly<Record<SlugDeFormation, string>> = {
  'prompt-grand-public': $localize`:@@gp.titre:Ce qui marche vraiment dans un prompt, au quotidien`,
  'prompt-decideurs': $localize`:@@dec.titre:Ce qui marche vraiment dans un prompt, pour décider`,
  'prompt-developpeurs': $localize`:@@dev.titre:Ce qui marche vraiment dans un prompt, avec un agent de code`,
  'automatiser-avec-ia': $localize`:@@automatiser.titre:Automatiser une tâche sans perdre la main`,
  'audit-seo-diy': $localize`:@@trouve.titre:Votre site est-il trouvé\u00a0?`,
  'prouver-son-code-avec-une-ia': $localize`:@@prouver.titre:Faire prouver son code à une IA`,
};

export const FORMATIONS_A_PARIER: readonly SlugDeFormation[] = [
  'prompt-grand-public',
  'prompt-decideurs',
  'prompt-developpeurs',
];
