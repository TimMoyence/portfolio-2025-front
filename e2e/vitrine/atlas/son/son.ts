import { expect, type Locator, type Page } from '@playwright/test';
import { baseSsr, exigerLaPorteSsr } from '../../../porte-ssr';
import { attendreAngular, ouvrir, sansContenu } from '../../ouvrir';

interface Ecoute {
  readonly etats: readonly AudioContextState[];
  readonly volume: number;
}

export const ACTIVER = 'Activer le son';
export const COUPER = 'Couper le son';
export const SILENCE: Ecoute['volume'] = 0;

export const boutonDuSon = (page: Page, nom: string | RegExp = /le son$/): Locator =>
  page.locator('main').getByRole('button', { name: nom });

const brancherLEcoute = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const contextes: AudioContext[] = [];
    const sondes: AnalyserNode[] = [];
    const brancher = AudioNode.prototype.connect as (
      this: AudioNode,
      ...suite: unknown[]
    ) => AudioNode;
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        contextes.push(this);
      }
    };
    AudioNode.prototype.connect = function (this: AudioNode, ...suite: unknown[]) {
      if (suite[0] instanceof AudioDestinationNode) {
        const sonde = this.context.createAnalyser();
        brancher.call(this, sonde);
        sondes.push(sonde);
      }
      return brancher.apply(this, suite);
    } as typeof AudioNode.prototype.connect;
    Object.assign(window, {
      ecouter: () => ({
        etats: contextes.map(({ state }) => state),
        volume: Math.max(
          0,
          ...sondes
            .filter(({ context }) => context.state === 'running')
            .map((sonde) => {
              const onde = new Float32Array(sonde.fftSize);
              sonde.getFloatTimeDomainData(onde);
              return Math.max(...onde.map(Math.abs));
            }),
        ),
      }),
    });
  });

export const ecouter = (page: Page): Promise<Ecoute> =>
  page.evaluate(() => (Reflect.get(window, 'ecouter') as () => Ecoute)());

export const volume = async (page: Page): Promise<number> => (await ecouter(page)).volume;

export async function arriverAvecUneEcoute(
  page: Page,
  adresse = `${baseSsr}/fr`,
  options?: { anglaise: boolean },
): Promise<void> {
  exigerLaPorteSsr(options);
  await sansContenu(page);
  await brancherLEcoute(page);
  await ouvrir(page, adresse);
  await attendreAngular(page);
}

export async function activerLeSon(page: Page): Promise<void> {
  await boutonDuSon(page, ACTIVER).click();
  await expect(boutonDuSon(page)).toHaveAccessibleName(COUPER);
  await expect.poll(() => volume(page)).toBeGreaterThan(0.001);
}

export async function cacherLOnglet(page: Page, cache: boolean): Promise<void> {
  await page.evaluate((hidden) => {
    Object.defineProperties(document, {
      hidden: { value: hidden, configurable: true },
      visibilityState: { value: hidden ? 'hidden' : 'visible', configurable: true },
    });
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  }, cache);
}

export async function cacherPuisMontrerLOnglet(page: Page): Promise<void> {
  await cacherLOnglet(page, true);
  await cacherLOnglet(page, false);
}

export async function exigerLeSilenceAuRetour(page: Page): Promise<void> {
  await cacherPuisMontrerLOnglet(page);
  await expect.poll(async () => (await ecouter(page)).etats).toEqual(['closed']);
}
