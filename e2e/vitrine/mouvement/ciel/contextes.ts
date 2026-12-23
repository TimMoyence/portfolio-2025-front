import { type Page } from '@playwright/test';

export const refuserWebgl2 = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const demander = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...demande: [string]) {
        return demande[0] === 'webgl2' ? null : (Reflect.apply(demander, this, demande) as unknown);
      },
    });
  });
};

export const retenirLesContextes = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const contextes: { gl: WebGL2RenderingContext; perte: WEBGL_lose_context | null }[] = [];
    Object.assign(window, { contextes });
    const demander = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...demande: [string]) {
        const contexte: unknown = Reflect.apply(demander, this, demande);
        if (contexte instanceof WebGL2RenderingContext) {
          contextes.push({ gl: contexte, perte: contexte.getExtension('WEBGL_lose_context') });
        }
        return contexte;
      },
    });
  });

export const lireLesContextes = (page: Page) =>
  page.evaluate(() =>
    (Reflect.get(window, 'contextes') as { gl: WebGL2RenderingContext }[]).map(({ gl }) => ({
      dansLeDocument: (gl.canvas as HTMLCanvasElement).isConnected,
      perdu: gl.isContextLost(),
    })),
  );

export const agirSurLeContexte = (
  page: Page,
  geste: 'loseContext' | 'restoreContext',
): Promise<void> =>
  page.evaluate((nom) => {
    const [premier] = Reflect.get(window, 'contextes') as { perte: WEBGL_lose_context | null }[];
    if (premier === undefined) throw new Error('aucun contexte WebGL2');
    premier.perte?.[nom]();
  }, geste);
