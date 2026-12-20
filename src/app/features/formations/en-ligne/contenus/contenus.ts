import type { SlugDeFormation } from '../../../../core/config/formations-en-ligne';
import type { ContenuDeFormation } from '../formation.model';
import { AUDIT_SEO_DIY } from './audit-seo-diy';
import { AUTOMATISER_AVEC_IA } from './automatiser-avec-ia';
import { PROUVER_SON_CODE_AVEC_UNE_IA } from './prouver-son-code-avec-une-ia';

export const CONTENUS: Readonly<Record<SlugDeFormation, ContenuDeFormation>> = {
  'automatiser-avec-ia': AUTOMATISER_AVEC_IA,
  'audit-seo-diy': AUDIT_SEO_DIY,
  'prouver-son-code-avec-une-ia': PROUVER_SON_CODE_AVEC_UNE_IA,
};
