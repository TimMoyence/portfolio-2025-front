#!/usr/bin/env node
// Usage : node scripts/update-seo-lastmod.mjs [--check]
//   --check : n'ecrit pas, log les diff et exit 1 si desynchro (pour CI).

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

import { RACINE, cheminDuDepot } from './lib/depot.mjs';
import { datePortee, revsIgnorees } from './lib/lastmod.mjs';

const metadataPath = cheminDuDepot('src/assets/seo/seo-metadata.json');

const pathToSources = {
  '/': ['src/app/features/home', 'src/app/app.component.ts'],
  '/presentation': ['src/app/features/presentation'],
  '/projets': ['src/app/features/projets'],
  '/contact': ['src/app/features/contact'],
  '/offer': ['src/app/features/offer'],
  '/growth-audit': ['src/app/features/growth-audit'],
  '/formations': ['src/app/features/formations'],
  '/formations/ia-solopreneurs': ['src/app/features/formations/ia-solopreneurs'],
  '/formations/ia-solopreneurs/toolkit': ['src/app/features/formations/ia-solopreneurs/toolkit'],
  ...Object.fromEntries(
    ['automatiser-avec-ia', 'audit-seo-diy', 'prouver-son-code-avec-une-ia'].map((slug) => [
      `/formations/${slug}`,
      [`src/app/features/formations/en-ligne/contenus/${slug}.ts`],
    ]),
  ),
  '/terms': ['src/app/features/annexes/terms'],
  '/privacy': ['src/app/features/annexes/privacy'],
  '/login': ['src/app/features/auth'],
  '/register': ['src/app/features/auth'],
  '/forgot-password': ['src/app/features/auth'],
  '/reset-password': ['src/app/features/auth'],
  '/verify-email': ['src/app/features/auth'],
  '/profil': ['src/app/features/profile'],
};

const REVS_IGNOREES = revsIgnorees(
  existsSync(cheminDuDepot('.git-blame-ignore-revs'))
    ? readFileSync(cheminDuDepot('.git-blame-ignore-revs'), 'utf8')
    : '',
);

function lastCommitDate(paths) {
  try {
    const gitArgs = ['log', '--format=%H %ad', '--date=short', '--', ...paths];
    // eslint-disable-next-line sonarjs/no-os-command-from-path -- outil de depot lance depuis le poste dev / la CI : figer un chemin absolu casserait les installations Homebrew (/opt/homebrew/bin), nvm ou corepack
    const journal = execFileSync('git', gitArgs, {
      encoding: 'utf-8',
      cwd: RACINE,
      maxBuffer: 1 << 26,
    });
    return datePortee(journal, REVS_IGNOREES);
  } catch {
    return null;
  }
}

function findMissingSources() {
  const missing = [];
  for (const [path, sources] of Object.entries(pathToSources)) {
    for (const source of sources) {
      if (!existsSync(cheminDuDepot(source))) {
        missing.push({ path, source });
      }
    }
  }
  return missing;
}

const UP_TO_DATE_MESSAGE = '[seo-lastmod] Aucun changement (seo-metadata a jour)';

function reportMissingSources(missingSources) {
  if (missingSources.length === 0) return;
  console.error('[seo-lastmod] Sources declarees introuvables :');
  for (const m of missingSources) {
    console.error(`  ${m.path} -> ${m.source}`);
  }
}

function collectLastmodDiffs(metadata) {
  const diffs = [];
  for (const page of metadata.pages) {
    if (page.index === false) continue;
    const sources = pathToSources[page.path];
    if (!sources) continue;

    const date = lastCommitDate(sources);
    if (!date) continue;
    if (page.lastmod === date) continue;

    diffs.push({ path: page.path, old: page.lastmod, new: date });
    page.lastmod = date;
  }
  return diffs;
}

function checkExitCode(diffs, missingSources) {
  if (diffs.length > 0) {
    console.error('[seo-lastmod] Desynchronisation detectee :');
    for (const d of diffs) {
      console.error(`  ${d.path} : ${d.old} -> ${d.new}`);
    }
    console.error('Executez "npm run seo:lastmod" pour regenerer.');
  }
  if (diffs.length === 0 && missingSources.length === 0) {
    console.log(UP_TO_DATE_MESSAGE);
    return 0;
  }
  return 1;
}

// Le fichier reste edite a la main (titres, descriptions) et donc soumis a
// `format:check` : on le reformate avec Prettier lui-meme plutot que de se
// fier a JSON.stringify, dont l'eclatement systematique des tableaux courts
// laissait le depot non conforme apres chaque `npm run build`.
async function writeFormattedMetadata(metadata) {
  const prettierOptions = await resolveConfig(metadataPath);
  const formatted = await format(JSON.stringify(metadata, null, 2), {
    ...prettierOptions,
    filepath: metadataPath,
  });
  writeFileSync(metadataPath, formatted);
}

async function main() {
  const check = process.argv.includes('--check');
  const metadata = JSON.parse(readFileSync(metadataPath, 'utf-8'));

  const missingSources = findMissingSources();
  reportMissingSources(missingSources);

  const diffs = collectLastmodDiffs(metadata);

  if (check) {
    const code = checkExitCode(diffs, missingSources);
    if (code !== 0) process.exit(code);
    return;
  }

  if (diffs.length === 0) {
    console.log(UP_TO_DATE_MESSAGE);
    return;
  }

  await writeFormattedMetadata(metadata);
  console.log(`[seo-lastmod] ${diffs.length} page(s) mise(s) a jour :`);
  for (const d of diffs) {
    console.log(`  ${d.path} : ${d.old} -> ${d.new}`);
  }
}

await main();
