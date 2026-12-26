import { defineConfig, devices } from '@playwright/test';
import { lireLaTranche } from './src/testing/environnement/tranche-de-la-suite';

const tranche = lireLaTranche(process.env['PLAYWRIGHT_TRANCHE']);

const SPECS_BANC = 'banc/**/*.spec.ts';

const baseSsr = process.env['SSR_BASE_URL'];

const baseSsrAnglais = process.env['SSR_EN_BASE_URL'];

function projetsDemandes(arguments_: readonly string[]): string[] {
  return arguments_.flatMap((argument, rang) => {
    if (argument.startsWith('--project=')) {
      return [argument.slice('--project='.length)];
    }
    const suivant = arguments_[rang + 1];
    return argument === '--project' && suivant !== undefined ? [suivant] : [];
  });
}

const banc = projetsDemandes(process.argv).includes('banc');

const basesDuBanc = {
  fr: process.env['BANC_URL_FRONT'] ?? 'http://localhost:4010',
  en: process.env['BANC_URL_FRONT_ANGLAIS'] ?? 'http://localhost:4011',
};

const serveurAngular = {
  command: 'npm run start',
  url: 'http://localhost:4200',
  reuseExistingServer: !process.env['CI'],
  timeout: 180_000,
};

const serveurDeLocale = (serveur: string, base: string | undefined) =>
  base === undefined || base === ''
    ? []
    : [
        {
          command: `node ${serveur}`,
          url: `${base}/sitemap.xml`,
          env: { PORT: new URL(base).port },
          reuseExistingServer: !process.env['CI'],
          timeout: 180_000,
        },
      ];

const serveurSsr = [
  ...serveurDeLocale('dist/portfolio-app/server/fr/server.mjs', baseSsr),
  ...serveurDeLocale('dist/portfolio-app/server/en/server.mjs', baseSsrAnglais),
];

const serveursDuBanc = Object.entries(basesDuBanc).map(([langue, base]) => ({
  command: `node dist/banc/server/${langue}/server.mjs`,
  url: `${base}/${langue}/cours/rejoindre`,
  env: {
    PORT: new URL(base).port,
    PORTFOLIO_ARTICLE_API_URL: process.env['BANC_URL_API'] ?? '',
  },
  reuseExistingServer: !process.env['CI'],
  timeout: 180_000,
}));

export default defineConfig({
  testDir: './e2e',
  outputDir: banc ? 'dist/banc-traces' : 'test-results',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  shard: tranche === null ? null : { current: tranche.rang + 1, total: tranche.total },
  reporter: process.env['CI'] ? [['github'], ['line']] : 'html',
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
    locale: 'fr-FR',
    launchOptions: {
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'],
    },
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: [SPECS_BANC],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'banc',
      testMatch: SPECS_BANC,
      fullyParallel: false,
      timeout: 120_000,
      expect: { timeout: 20_000 },
      use: { ...devices['Desktop Chrome'], baseURL: basesDuBanc.fr, trace: 'retain-on-failure' },
    },
  ],
  webServer: banc ? serveursDuBanc : [serveurAngular, ...serveurSsr],
});
