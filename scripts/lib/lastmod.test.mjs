import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { SOURCES_DES_PAGES, datePortee, revsIgnorees } from './lastmod.mjs';

const RANGEMENT = 'a'.repeat(40);
const CONTENU = 'b'.repeat(40);
const JOURNAL = `${RANGEMENT} 2026-11-03\n${CONTENU} 2026-10-16\n`;

const PROMPT = 'src/app/features/formations/en-ligne/contenus/prompt';

test('SEO-2 · corriger une mesure date la page de chaque niveau qui la montre, et elle seule', () => {
  const pagesDe = (fichier) =>
    Object.entries(SOURCES_DES_PAGES)
      .filter(([, sources]) => sources.includes(`${PROMPT}/${fichier}`))
      .map(([page]) => page);

  assert.deepEqual(pagesDe('preuves.ts'), [
    '/formations/prompt-grand-public',
    '/formations/prompt-decideurs',
  ]);
  assert.deepEqual(pagesDe('preuves-des-agents.ts'), ['/formations/prompt-developpeurs']);
});

test('DAT-1 · chaque page date d’une source qui existe', () => {
  const absentes = Object.entries(SOURCES_DES_PAGES).flatMap(([page, sources]) =>
    sources.filter((source) => !existsSync(source)).map((source) => `${page} : ${source}`),
  );

  assert.ok(Object.keys(SOURCES_DES_PAGES).length > 10);
  assert.deepEqual(absentes, []);
});

test('DAT-2 · chaque page du sitemap a une source, donc une date qui avance avec elle', () => {
  const { pages } = JSON.parse(readFileSync('src/assets/seo/seo-metadata.json', 'utf8'));
  const publiques = pages.filter(({ index }) => index !== false).map(({ path }) => path);

  assert.ok(publiques.length > 20);
  assert.deepEqual(
    publiques.filter((path) => !(path in SOURCES_DES_PAGES)),
    [],
  );
});

test('LMD-01 · un commit listé n’avance pas le lastmod : la page prend la date du dernier commit non listé', () => {
  const ignorees = revsIgnorees(`# rangement par sujet\n\n  ${RANGEMENT}  \r\n`);

  assert.deepEqual(
    {
      avecLeRangementListe: datePortee(JOURNAL, ignorees),
      seulementLeRangement: datePortee(`${RANGEMENT} 2026-11-03\n`, ignorees),
      shaAbrege: datePortee(JOURNAL, revsIgnorees(RANGEMENT.slice(0, 8))),
      commentaireEnFinDeLigne: datePortee(
        JOURNAL,
        revsIgnorees(`${RANGEMENT.toUpperCase()} # rangement\n`),
      ),
      listeVide: datePortee(JOURNAL, revsIgnorees('')),
      journalVide: datePortee('', ignorees),
    },
    {
      avecLeRangementListe: '2026-10-16',
      seulementLeRangement: null,
      shaAbrege: '2026-11-03',
      commentaireEnFinDeLigne: '2026-10-16',
      listeVide: '2026-11-03',
      journalVide: null,
    },
  );
});
