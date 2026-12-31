import type { Locator } from '@playwright/test';

export const ancienVernis = (racine: Locator): Promise<readonly string[]> =>
  racine.evaluate((article) => {
    const ANCIENNES = ['rgb(39, 116, 101)', 'rgb(184, 130, 44)'];
    return [article, ...article.querySelectorAll('*')].flatMap((element) => {
      const style = getComputedStyle(element);
      const teintes = [style.color, style.backgroundColor, style.borderLeftColor];
      const vernie =
        style.backdropFilter !== 'none' ||
        style.backgroundImage.includes('gradient') ||
        teintes.some((teinte) => ANCIENNES.includes(teinte));
      return vernie ? [element.className || element.tagName.toLowerCase()] : [];
    });
  });
