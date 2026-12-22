import type { Locator } from '@playwright/test';

export const ECRANS = [
  { nom: 'téléphone', viewport: { width: 375, height: 664 } },
  { nom: '14 pouces', viewport: { width: 1512, height: 900 } },
] as const;

export const DANS_L_ECRAN = 'entre l’en-tête et le bas visible';

export const placeDe = (cible: Locator): Promise<string> =>
  cible.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    const basDeLEnTete = document.querySelector('.asili-nav')?.getBoundingClientRect().bottom ?? 0;
    const bandeau = document.querySelector('.cookie-banner');
    const basVisible = bandeau ? bandeau.getBoundingClientRect().top : innerHeight;
    if (top < basDeLEnTete) return `sous l’en-tête : ${top} < ${basDeLEnTete}`;
    if (bottom > basVisible) return `sous le bas visible : ${bottom} > ${basVisible}`;
    return 'entre l’en-tête et le bas visible';
  });
