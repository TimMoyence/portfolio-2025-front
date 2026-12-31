import { expect } from '@playwright/test';
import { rapportDeContraste } from '../../src/testing/rendu/contraste';

export interface Contour {
  readonly outlineColor: string;
  readonly outlineStyle: string;
  readonly fond: string;
}

export function exigerDesContoursVisibles(contours: readonly Contour[]): void {
  for (const { outlineColor, outlineStyle, fond } of contours) {
    expect(outlineStyle).toBe('solid');
    expect(rapportDeContraste(outlineColor, fond)).toBeGreaterThanOrEqual(3);
  }
}
