import type { Page } from '@playwright/test';
import { alphaDe, couleursDe, poserSur } from '../../../src/testing/rendu/contraste';

export const baseDe = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const sonde = document.createElement('div');
    sonde.style.backgroundColor = 'var(--bg)';
    document.body.append(sonde);
    const couleur = getComputedStyle(sonde).backgroundColor;
    sonde.remove();
    return couleur;
  });

export const fondsSur = (base: string, fonds: string): readonly string[] => [
  base,
  ...couleursDe(fonds)
    .filter((fond) => alphaDe(fond) > 0)
    .map((fond) => poserSur(fond, base)),
];
