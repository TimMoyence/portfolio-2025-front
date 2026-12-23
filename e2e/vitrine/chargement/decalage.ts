import type { Page } from '@playwright/test';

export const SEUIL_DE_LIGHTHOUSE = 0.1;

interface DecalageDeMiseEnPage extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

interface FenetreQuiMesure extends Window {
  cls: number;
}

export const mesurerLeCls = (): void => {
  const fenetre = window as unknown as FenetreQuiMesure;
  const session = { debut: 0, dernier: 0, somme: 0 };
  fenetre.cls = 0;
  new PerformanceObserver((liste) => {
    for (const entree of liste.getEntries() as DecalageDeMiseEnPage[]) {
      if (entree.hadRecentInput) continue;
      const nouvelleSession =
        entree.startTime - session.dernier > 1000 || entree.startTime - session.debut > 5000;
      if (nouvelleSession) Object.assign(session, { debut: entree.startTime, somme: 0 });
      session.dernier = entree.startTime;
      session.somme += entree.value;
      fenetre.cls = Math.max(fenetre.cls, session.somme);
    }
  }).observe({ type: 'layout-shift', buffered: true });
};

export const lireLeCls = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return (window as unknown as FenetreQuiMesure).cls;
  });
