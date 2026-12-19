import type { SlugDeFormation } from '../../../../core/config/formations-en-ligne';
import type { ContenuDeFormation } from '../formation.model';
import { AUTOMATISER_AVEC_IA } from './automatiser-avec-ia';

export const CONTENUS: Readonly<Partial<Record<SlugDeFormation, ContenuDeFormation>>> = {
  'automatiser-avec-ia': AUTOMATISER_AVEC_IA,
};
