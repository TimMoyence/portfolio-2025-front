import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

import { cheminDuDepot, lireTexte } from '../lib/depot.mjs';

const LIRE_LA_CONFIGURATION = `
  import { registerHooks } from 'node:module';
  const trouver = (nom, contexte, suivant) => {
    try {
      return suivant(nom, contexte);
    } catch {
      return suivant(nom + '.ts', contexte);
    }
  };
  registerHooks({
    resolve: (nom, contexte, suivant) => {
      const trouve = trouver(nom, contexte, suivant);
      return trouve.url.endsWith('.json') ? { ...trouve, importAttributes: { type: 'json' } } : trouve;
    },
  });
  const { default: configuration } = await import('./playwright.config.ts');
  console.log(
    JSON.stringify({
      sortie: configuration.outputDir,
      commandes: configuration.webServer.map(({ command }) => command),
    }),
  );
`;

const configurationDe = (projet) => {
  const lecture = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', LIRE_LA_CONFIGURATION, '--', `--project=${projet}`],
    {
      cwd: cheminDuDepot('.'),
      encoding: 'utf8',
      env: { ...process.env, SSR_BASE_URL: 'http://localhost:4400', SSR_EN_BASE_URL: '' },
    },
  );
  assert.equal(lecture.status, 0, lecture.stderr);
  return JSON.parse(lecture.stdout);
};

const { options, configurations } = JSON.parse(lireTexte(cheminDuDepot('angular.json'))).projects[
  'portfolio-app'
].architect.build;

test('le banc sert la construction du banc, qu une construction du site ne remplace pas', () => {
  const dossier = configurations.banc.outputPath;

  assert.notEqual(dossier ?? options.outputPath, options.outputPath);
  assert.deepEqual(configurationDe('banc').commandes, [
    `node ${dossier}/server/fr/server.mjs`,
    `node ${dossier}/server/en/server.mjs`,
  ]);
});

test('le banc écrit ses traces à part, qu un autre essai ne vide pas', () => {
  assert.notEqual(configurationDe('banc').sortie, configurationDe('chromium').sortie);
});
