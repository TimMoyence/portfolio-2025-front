import { expect, test, type Page } from '@playwright/test';
import { baseSsr } from '../../../porte-ssr';
import { sansContenu, TELEPHONE } from '../../../vitrine/ouvrir';
import { attendreLaScene, laisserPasser, observerLaScene } from '../../lieu/scene';

interface Reception {
  readonly transferSize: number;
  readonly requestStart: number;
  readonly responseStart: number;
  readonly responseEnd: number;
}

const recu = (octets: number, debut: number, fin: number, attente = 0): Reception => ({
  transferSize: octets,
  requestStart: debut - attente,
  responseStart: debut,
  responseEnd: fin,
});

const OCTETS_PAR_MEGABIT = 125_000;

const passantsDemandes = (page: Page): readonly string[] => {
  const demandes: string[] = [];
  page.on('request', (requete) => {
    if (requete.url().includes('/assets/3d/passants')) demandes.push(requete.url());
  });
  return demandes;
};

const recevoir = async (page: Page, receptions: readonly Reception[]): Promise<void> => {
  await page.addInitScript((lignes) => {
    const lire = performance.getEntriesByType.bind(performance);
    performance.getEntriesByType = (genre) =>
      genre === 'resource' ? (lignes as unknown as PerformanceEntryList) : lire(genre);
  }, receptions);
};

const ouvrirApres = async (
  page: Page,
  receptions: readonly Reception[],
): Promise<readonly string[]> => {
  await recevoir(page, receptions);
  const demandes = passantsDemandes(page);
  await page.goto('/presentation');
  await attendreLaScene(page);
  return demandes;
};

test.use({ viewport: TELEPHONE });

test.beforeEach(async ({ page }) => {
  test.slow();
  await sansContenu(page);
  await observerLaScene(page);
});

const LENTS = [
  { nom: '1,6 Mbit/s', receptions: [recu(1.6 * OCTETS_PAR_MEGABIT, 100, 1100)] },
  { nom: '2,9 Mbit/s', receptions: [recu(2.9 * OCTETS_PAR_MEGABIT, 100, 1100)] },
  {
    nom: 'un cache vide de sens ne masque pas un réseau lent',
    receptions: [recu(0, 0, 900), recu(200_000, 1000, 2000)],
  },
  {
    nom: 'un gros fichier parmi de petits, 1,6 Mbit/s en tout',
    receptions: [recu(100_000, 0, 1000), ...Array.from({ length: 5 }, () => recu(20_000, 0, 1000))],
  },
];

for (const { nom, receptions } of LENTS) {
  test(`RES-2 · ${nom} : la scène, sans les passants`, async ({ page }) => {
    const demandes = await ouvrirApres(page, receptions);
    await laisserPasser(page, 3000);

    expect(demandes).toEqual([]);
  });
}

const RAPIDES = [
  { nom: '3 Mbit/s', receptions: [recu(3 * OCTETS_PAR_MEGABIT, 100, 1100)] },
  { nom: 'tout vient du cache', receptions: [recu(0, 0, 900), recu(0, 900, 1800)] },
  {
    nom: 'de petits fichiers ralentis par la latence',
    receptions: [
      ...[0, 1, 2, 3, 4, 5].map((rang) => recu(20_000, rang * 200, rang * 200 + 190)),
      recu(200_000, 1300, 1530),
    ],
  },
  {
    nom: 'un gros fichier parmi de petits, 4 Mbit/s en tout',
    receptions: [
      recu(100_000, 0, 1000),
      ...Array.from({ length: 20 }, () => recu(20_000, 0, 1000)),
    ],
  },
  { nom: 'moins de 100 Ko reçus', receptions: [recu(99_000, 0, 1000)] },
  {
    nom: 'deux fichiers de 300 Ko en même temps',
    receptions: [recu(300_000, 0, 1000), recu(300_000, 0, 1000)],
  },
  {
    nom: '150 ms d’attente à chaque fichier',
    receptions: [0, 1, 2, 3, 4].map((rang) =>
      recu(60_000, rang * 200 + 150, rang * 200 + 200, 150),
    ),
  },
];

for (const { nom, receptions } of RAPIDES) {
  test(`RES-2 · ${nom} : les passants arrivent`, async ({ page }) => {
    const demandes = await ouvrirApres(page, receptions);

    await expect.poll(() => demandes.length, { timeout: 15_000 }).toBeGreaterThan(0);
    expect(demandes[0]).toContain('.glb');
  });
}

for (const { nom, megabits, attendus } of [
  { nom: '4G faible', megabits: 1.6, attendus: false },
  { nom: '4G moyenne', megabits: 5, attendus: true },
  { nom: 'bonne 4G', megabits: 20, attendus: true },
]) {
  test(`RES-2 · ${nom} réellement bridée : passants ${attendus ? 'présents' : 'absents'}`, async ({
    page,
  }) => {
    expect(baseSsr, 'le site construit doit être fourni').not.toBe('');
    const reseau = await page.context().newCDPSession(page);
    await reseau.send('Network.enable');
    await reseau.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: megabits * OCTETS_PAR_MEGABIT,
      uploadThroughput: 0.75 * OCTETS_PAR_MEGABIT,
    });
    const demandes = passantsDemandes(page);
    await page.goto(`${baseSsr}/fr/presentation`);
    await attendreLaScene(page);
    await laisserPasser(page, 3000);

    expect(demandes.length > 0).toBe(attendus);
  });
}
