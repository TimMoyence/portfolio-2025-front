import { type APIRequestContext, type Page } from '@playwright/test';
import { baseAnglaise, baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { ouvrirLeCiel } from './atlas';

export async function ouvrirLeCielAnglais(page: Page, instant?: string): Promise<void> {
  exigerLaPorteSsr({ anglaise: true });
  await ouvrirLeCiel(page, { chemin: `${baseAnglaise}/en`, instant });
}

export async function accueilServi(request: APIRequestContext): Promise<string> {
  exigerLaPorteSsr();
  return (await request.get(`${baseSsr}/fr`)).text();
}

export const placesDuTitreEtDuBouton = (page: Page) =>
  page.evaluate(() =>
    ['.hero h1', '.hero-cta .btn-teal'].map((selecteur) => {
      const { x, y } = document.querySelector(selecteur)!.getBoundingClientRect();
      return { selecteur, x: Math.round(x), y: Math.round(y) };
    }),
  );
