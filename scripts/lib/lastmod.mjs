export const SOURCES_DES_PAGES = {
  '/': ['src/app/features/home', 'src/app/app.component.ts'],
  '/presentation': ['src/app/features/presentation'],
  '/projets': ['src/app/features/projets'],
  ...Object.fromEntries(
    [
      'atlanticbike',
      'maria-naumenko',
      'musaium',
      'gestion-de-chais',
      'ifs-academy',
      'zenfirst-renta',
      'morning-brief',
      'portail-eg',
      'schema-atlas',
      'slide-shot',
      'outillage-claude',
      'fourmizzz-suite',
    ].map((slug) => [
      `/projets/${slug}`,
      ['src/app/features/projets/fiche', 'src/app/features/projets/realisations.data.ts'],
    ]),
  ),
  '/articles': ['src/app/features/articles'],
  '/contact': ['src/app/features/contact'],
  '/offer': ['src/app/features/offer'],
  '/growth-audit': ['src/app/features/growth-audit'],
  '/formations': ['src/app/features/formations'],
  '/formations/digitale': ['src/app/features/formations/catalogue'],
  '/formations/cours': ['src/app/features/formations/catalogue'],
  ...Object.fromEntries(
    ['automatiser-avec-ia', 'audit-seo-diy', 'prouver-son-code-avec-une-ia'].map((slug) => [
      `/formations/${slug}`,
      ['titres', `cas-reel/${slug}`, `cas-reel/hypotheses-${slug}`].map(
        (nom) => `src/app/features/formations/en-ligne/contenus/${nom}.ts`,
      ),
    ]),
  ),
  ...Object.fromEntries(
    [
      ['grand-public', 'preuves'],
      ['decideurs', 'preuves'],
      ['developpeurs', 'preuves-des-agents'],
    ].map(([niveau, preuves]) => [
      `/formations/prompt-${niveau}`,
      ['titres', `prompt/prompt-${niveau}`, `prompt/hypotheses-${niveau}`, `prompt/${preuves}`].map(
        (nom) => `src/app/features/formations/en-ligne/contenus/${nom}.ts`,
      ),
    ]),
  ),
  ...Object.fromEntries(
    ['decideurs', 'developpeurs'].map((niveau) => [
      `/formations/ia-contredit-ia-${niveau}`,
      [
        'titres',
        `contredire/ia-contredit-ia-${niveau}`,
        `contredire/hypotheses-${niveau}`,
        'contredire/preuves',
      ].map((nom) => `src/app/features/formations/en-ligne/contenus/${nom}.ts`),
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

/**
 * @param {string} texte
 * @returns {Set<string>}
 */
export const revsIgnorees = (texte) =>
  new Set(
    texte
      .split('\n')
      .map((ligne) => ligne.split('#')[0].trim().toLowerCase())
      .filter((ligne) => /^[0-9a-f]{40}$/.test(ligne)),
  );

/**
 * @param {string} journal
 * @param {ReadonlySet<string>} ignorees
 * @returns {string | null}
 */
export const datePortee = (journal, ignorees) =>
  journal
    .split('\n')
    .map((ligne) => ligne.trim().split(/\s+/))
    .find(([sha, date]) => sha && date && !ignorees.has(sha))?.[1] ?? null;
