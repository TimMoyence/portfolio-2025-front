import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { SEUIL_DE_LIGHTHOUSE, lireLeCls, mesurerLeCls } from '../../chargement/decalage';
import { refuserWebgl2 } from '../../mouvement/ciel/contextes';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';
import { attendreLaVue } from './atlas';

const PAUSE_MS = 600;
const OUVERTURE_DU_CIEL = /<nav[^>]*class="atlas"[^>]*>/;

const LARGES = [
  { width: 1024, height: 768 },
  { width: 1350, height: 940 },
];

async function servirEnDeuxMorceaux(page: string): Promise<Server> {
  const ouverture = OUVERTURE_DU_CIEL.exec(page)!;
  const coupe = ouverture.index + ouverture[0].length;
  const serveur = createServer((demande, reponse) => {
    if (demande.url !== '/fr') {
      reponse.writeHead(302, { location: `${baseSsr}${demande.url}` }).end();
      return;
    }
    reponse.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    reponse.write(page.slice(0, coupe));
    setTimeout(() => reponse.end(page.slice(coupe)), PAUSE_MS);
  });
  await new Promise<void>((pret) => serveur.listen(0, 'localhost', pret));
  return serveur;
}

const mesurer = async (page: Page): Promise<void> => {
  exigerLaPorteSsr();
  await sansContenu(page);
  await page.addInitScript(mesurerLeCls);
};

test.describe('ACC-4 · le ciel prend sa place sans décaler la page', () => {
  for (const viewport of LARGES) {
    test.describe(`${viewport.width} px`, () => {
      test.use({ viewport });

      test('ACC-4 · page reçue en deux morceaux, coupée au début du ciel', async ({
        page,
        request,
      }) => {
        await mesurer(page);
        const serveur = await servirEnDeuxMorceaux(
          await (await request.get(`${baseSsr}/fr`)).text(),
        );
        try {
          await ouvrir(page, `http://localhost:${(serveur.address() as AddressInfo).port}/fr`);
          expect(await lireLeCls(page)).toBeLessThan(SEUIL_DE_LIGHTHOUSE / 10);
        } finally {
          serveur.closeAllConnections();
          serveur.close();
        }
      });

      test('ACC-4 · sans WebGL2, la liste remplace le ciel', async ({ page }) => {
        await mesurer(page);
        await refuserWebgl2(page);
        await ouvrir(page, `${baseSsr}/fr`);
        await attendreAngular(page);
        await attendreLaVue(page, 'liste');

        expect(await lireLeCls(page)).toBeLessThan(SEUIL_DE_LIGHTHOUSE / 10);
      });
    });
  }
});
