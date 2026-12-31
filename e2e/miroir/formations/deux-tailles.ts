import { test } from '@playwright/test';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';

export function auxDeuxTailles(sujet: string, declarer: () => void): void {
  for (const viewport of [TELEPHONE, ORDINATEUR]) {
    test.describe(`${sujet} à ${viewport.width} px`, () => {
      test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });
      declarer();
    });
  }
}
