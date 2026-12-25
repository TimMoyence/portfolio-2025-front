import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';

const TRACES = {
  message: 'M4 5h16v11H9l-5 4z',
  regles: 'M5 6h1M5 12h1M5 18h1M10 6h9M10 12h9M10 18h9',
  page: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  loupe: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.5 15.5L21 21',
  coche: 'M4 12.5l5 5L20 6.5',
  code: 'M8 6l-5 6 5 6M16 6l5 6-5 6M13.5 4l-3 16',
  barres: 'M3 20h18M6 20v-9M12 20V4M18 20v-6',
  balance: 'M12 4v16M8 20h8M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z',
  croix: 'M6 6l12 12M18 6L6 18',
  crayon: 'M4 20l1-5L16 4l4 4L9 19z',
  curseur: 'M5 3l14 8-6 2-3 6z',
} as const;

export interface EtapeDeSchema {
  readonly nom: string;
  readonly trace: string;
}

export const SCHEMAS_DES_CARTES: Readonly<Record<SlugDeFormation, readonly EtapeDeSchema[]>> = {
  'prompt-grand-public': [
    { nom: $localize`:@@carte.gp.1:Six habitudes`, trace: TRACES.message },
    { nom: $localize`:@@carte.gp.2:Des études`, trace: TRACES.barres },
    { nom: $localize`:@@carte.gp.3:Votre demande`, trace: TRACES.crayon },
  ],
  'automatiser-avec-ia': [
    { nom: $localize`:@@carte.automatiser.1:Cinq messages`, trace: TRACES.message },
    { nom: $localize`:@@carte.automatiser.2:Vos règles`, trace: TRACES.regles },
    { nom: $localize`:@@carte.automatiser.3:Votre note du jour`, trace: TRACES.page },
  ],
  'prompt-decideurs': [
    { nom: $localize`:@@carte.dec.1:Trois devis`, trace: TRACES.page },
    { nom: $localize`:@@carte.dec.2:Vos critères`, trace: TRACES.regles },
    { nom: $localize`:@@carte.dec.3:Une comparaison`, trace: TRACES.balance },
  ],
  'audit-seo-diy': [
    { nom: $localize`:@@carte.trouve.1:Montrée 2\u00a0930 fois`, trace: TRACES.loupe },
    { nom: $localize`:@@carte.trouve.2:Choisie 3 fois`, trace: TRACES.curseur },
    { nom: $localize`:@@carte.trouve.3:Un autre titre`, trace: TRACES.crayon },
  ],
  'ia-contredit-ia-decideurs': [
    { nom: $localize`:@@carte.icd.dec.1:Un contrat`, trace: TRACES.page },
    { nom: $localize`:@@carte.icd.dec.2:Un résumé par IA`, trace: TRACES.message },
    { nom: $localize`:@@carte.icd.dec.3:Un contrôle`, trace: TRACES.loupe },
  ],
  'prompt-developpeurs': [
    { nom: $localize`:@@carte.dev.1:Une demande`, trace: TRACES.message },
    { nom: $localize`:@@carte.dev.2:Un agent de code`, trace: TRACES.code },
    { nom: $localize`:@@carte.dev.3:Un résultat`, trace: TRACES.coche },
  ],
  'prouver-son-code-avec-une-ia': [
    { nom: $localize`:@@carte.prouver.1:Un bug réel`, trace: TRACES.croix },
    { nom: $localize`:@@carte.prouver.2:Un test`, trace: TRACES.code },
    { nom: $localize`:@@carte.prouver.3:Une preuve`, trace: TRACES.coche },
  ],
  'ia-contredit-ia-developpeurs': [
    { nom: $localize`:@@carte.icd.dev.1:Le code d’une IA`, trace: TRACES.code },
    { nom: $localize`:@@carte.icd.dev.2:Une autre relit`, trace: TRACES.loupe },
    { nom: $localize`:@@carte.icd.dev.3:Des défauts`, trace: TRACES.croix },
  ],
};
