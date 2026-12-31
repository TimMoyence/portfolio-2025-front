import { expect, type Locator } from '@playwright/test';
import { rapportDeContraste } from '../../src/testing/rendu/contraste';

export interface Contour {
  readonly outlineColor: string;
  readonly outlineStyle: string;
  readonly fond: string;
}

export const contoursSur = (cibles: Locator, support: string): Promise<readonly Contour[]> =>
  cibles.evaluateAll(
    (elements, support) =>
      elements.map((element) => {
        (element as HTMLElement).focus({ preventScroll: true });
        const { outlineColor, outlineStyle } = getComputedStyle(element);
        const fond = getComputedStyle(element.closest(support) as Element).backgroundColor;
        return { outlineColor, outlineStyle, fond };
      }),
    support,
  );

export function exigerDesContoursVisibles(contours: readonly Contour[]): void {
  for (const { outlineColor, outlineStyle, fond } of contours) {
    expect(outlineStyle).toBe('solid');
    expect(rapportDeContraste(outlineColor, fond)).toBeGreaterThanOrEqual(3);
  }
}
