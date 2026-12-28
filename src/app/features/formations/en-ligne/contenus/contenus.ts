import type { SlugDeFormation } from '../../../../core/config/formations/formations-en-ligne';
import type { ContenuDeFormation } from '../formation.model';
import { AUDIT_SEO_DIY } from './cas-reel/audit-seo-diy';
import { AUTOMATISER_AVEC_IA } from './cas-reel/automatiser-avec-ia';
import { IA_CONTREDIT_IA_DECIDEURS } from './contredire/ia-contredit-ia-decideurs';
import { IA_CONTREDIT_IA_DEVELOPPEURS } from './contredire/ia-contredit-ia-developpeurs';
import { PROMPT_GRAND_PUBLIC } from './prompt/prompt-grand-public';
import { PROMPT_DECIDEURS } from './prompt/prompt-decideurs';
import { PROMPT_DEVELOPPEURS } from './prompt/prompt-developpeurs';
import { PROUVER_SON_CODE_AVEC_UNE_IA } from './cas-reel/prouver-son-code-avec-une-ia';

export const CONTENUS: Readonly<Record<SlugDeFormation, ContenuDeFormation>> = {
  'prompt-grand-public': PROMPT_GRAND_PUBLIC,
  'prompt-decideurs': PROMPT_DECIDEURS,
  'prompt-developpeurs': PROMPT_DEVELOPPEURS,
  'automatiser-avec-ia': AUTOMATISER_AVEC_IA,
  'audit-seo-diy': AUDIT_SEO_DIY,
  'prouver-son-code-avec-une-ia': PROUVER_SON_CODE_AVEC_UNE_IA,
  'ia-contredit-ia-decideurs': IA_CONTREDIT_IA_DECIDEURS,
  'ia-contredit-ia-developpeurs': IA_CONTREDIT_IA_DEVELOPPEURS,
};
