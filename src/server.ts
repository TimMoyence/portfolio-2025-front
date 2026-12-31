import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine, isMainModule } from '@angular/ssr/node';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bootstrap from './demarrage/main.server';
import type { SeoMetadataFile } from './app/core/seo/seo-metadata.model';
import { HTTP_RESPONSE_STATUS } from './app/core/ssr/http-response-status';
import { documentCacheControlFor } from './server/rendu/document-cache';
import { COURS_EN_SEANCE } from './app/core/config/cours-en-seance';
import { lecteurDePublicationsDeCours } from './server/api/cours-publication';
import { loadCsrShell } from './server/rendu/csr-shell';
import { lecteurDeMetadonneesSeo } from './server/seo/metadonnees-seo';
import { entetesDeLaRoute, isClientOnlyRoute } from './server/rendu/routes/routes-client';
import { redirigerLesPagesRetirees } from './server/rendu/redirects';
import { CHEMIN_DE_LA_CLE_INDEXNOW, servirLaCleIndexNow } from './server/seo/indexnow/cle-indexnow';
import { lecteurDArticlesDuSitemap } from './server/seo/sitemap/article-sitemap';
import { buildLlmsFullTxt, buildLlmsTxt, buildRobotsTxt } from './server/seo/seo-builders';
import { buildSecurityHeaders } from './server/rendu/security-headers';
import { injectSeoHead } from './server/seo/seo-injector';
import { routeDuSitemap } from './server/seo/sitemap/sitemap-route';
import {
  ALLOWED_HOSTS,
  buildBaseUrlFromRequest,
  cheminCanonique,
  demandeUnDocument,
  urlRefusee,
} from './server/rendu/url-utils';
import { LOCALES_DU_SITE } from './app/core/config/locales';
import { routeSansLocale } from './app/core/seo/pages/chemins';
import { localeParDefaut } from './app/core/seo/pages/pages-seo';
import { environment } from './environments/environment';
import { fournisseursDuRendu } from './server/api/api-interne';
import { baseDeLApi } from './server/api/base-de-l-api';

const API_INTERNE = process.env['PORTFOLIO_ARTICLE_API_URL'];
const fournisseursDeLApi = fournisseursDuRendu(
  environment,
  baseDeLApi({ apiBaseUrl: API_INTERNE, journal: console }, 'le rendu appelle l API publique'),
);

const serverDistFolder = dirname(fileURLToPath(import.meta.url));

const distRoot = resolve(serverDistFolder, '../..');

const browserDistFolder = resolve(distRoot, 'browser');

// Le container peut recevoir des requetes pour une autre locale (nginx, fallback),
// donc on resout dynamiquement le bon index.server.html selon l'URL.
const defaultIndexHtml = join(serverDistFolder, 'index.server.html');
const serverRoot = resolve(serverDistFolder, '..');

const resolveIndexHtml = (locale: string | null): string => {
  if (!locale) return defaultIndexHtml;
  const localeIndex = join(serverRoot, locale, 'index.server.html');
  if (fs.existsSync(localeIndex)) return localeIndex;
  return defaultIndexHtml;
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());

const poserLesEntetes = (res: Response, entetes: Readonly<Record<string, string>>): void => {
  for (const [nom, valeur] of Object.entries(entetes)) {
    res.setHeader(nom, valeur);
  }
};

app.use((req, res, next) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  poserLesEntetes(res, buildSecurityHeaders({ isHttps }));
  next();
});

app.use((req, res, next) => {
  if (urlRefusee(req.originalUrl)) {
    res.status(400).type('text/plain').send('Bad Request');
    return;
  }
  next();
});

app.use(redirigerLesPagesRetirees);

app.use((req, res, next) => {
  const canonique = cheminCanonique(req.path);
  if (canonique !== req.path) {
    const query = req.originalUrl.includes('?')
      ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
      : '';
    res.redirect(301, canonique + query);
    return;
  }
  next();
});

const commonEngine = new CommonEngine({
  allowedHosts: [...ALLOWED_HOSTS],
});

const SEO_METADATA_CANDIDATES = [
  resolve(browserDistFolder, 'fr/assets/seo/seo-metadata.json'),
  resolve(browserDistFolder, 'en/assets/seo/seo-metadata.json'),
  resolve(process.cwd(), 'src/assets/seo/seo-metadata.json'),
];

const loadSeoMetadata = lecteurDeMetadonneesSeo({
  candidats: SEO_METADATA_CANDIDATES,
  lireFichier: (candidat) => (fs.existsSync(candidat) ? fs.readFileSync(candidat, 'utf-8') : null),
  journal: console,
});

const loadArticleSitemap = lecteurDArticlesDuSitemap({
  apiBaseUrl: API_INTERNE,
  fetch: (url, init) => fetch(url, init),
  journal: console,
});

const loadCoursPublications = lecteurDePublicationsDeCours({
  apiBaseUrl: API_INTERNE,
  slugs: COURS_EN_SEANCE,
  fetch: (url, init) => fetch(url, init),
  journal: console,
});

app.get(
  '/sitemap.xml',
  routeDuSitemap({
    lireMetadata: loadSeoMetadata,
    lireArticles: loadArticleSitemap,
    lirePublicationsDeCours: loadCoursPublications,
    baseUrlDe: buildBaseUrlFromRequest,
  }),
);

app.get('/robots.txt', (req, res) => {
  const metadata = loadSeoMetadata();
  const baseUrl = buildBaseUrlFromRequest(req, metadata?.site.baseUrl);

  if (!metadata) {
    res.type('text/plain').send(`User-agent: *\nDisallow:\nSitemap: ${baseUrl}/sitemap.xml\n`);
    return;
  }

  const robots = buildRobotsTxt(metadata, baseUrl);
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
  res.type('text/plain').send(robots);
});

for (const [fichier, construire] of [
  ['llms.txt', buildLlmsTxt],
  ['llms-full.txt', buildLlmsFullTxt],
] as const) {
  app.get(`/${fichier}`, (req, res) => {
    const metadata = loadSeoMetadata();
    if (!metadata) {
      res.status(404).type('text/plain').send(`${fichier} not available`);
      return;
    }

    const baseUrl = buildBaseUrlFromRequest(req, metadata.site.baseUrl);
    const content = construire(metadata, baseUrl);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.type('text/plain').send(content);
  });
}

app.get('/BingSiteAuth.xml', (_req, res) => {
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0"?>\n<users>\n\t<user>86F57D63382B5EEFCB5BFE5B78CCD868</user>\n</users>`,
    );
});

app.get(CHEMIN_DE_LA_CLE_INDEXNOW, servirLaCleIndexNow);

const servirLeDossier = (dossier: string) => {
  const statique = express.static(resolve(browserDistFolder, dossier), {
    maxAge: '1y',
    index: false,
    redirect: false,
  });
  return (req: Request, res: Response, next: NextFunction): void =>
    demandeUnDocument(req.baseUrl + req.path) ? next() : statique(req, res, next);
};

for (const locale of LOCALES_DU_SITE) {
  app.use(`/${locale}`, servirLeDossier(locale));
}

app.use('/assets', servirLeDossier('fr/assets'));

app.use(servirLeDossier('.'));

const prerenderedFileOf = (urlLocale: string, route: string): string | null => {
  const candidate = resolve(browserDistFolder, urlLocale, route.slice(1) || '.', 'index.html');
  if (!candidate.startsWith(browserDistFolder)) return null;
  return fs.existsSync(candidate) ? candidate : null;
};

const envoyerLeDocument = (
  res: Response,
  html: string,
  entetes: Readonly<Record<string, string>>,
): void => {
  const cacheDeclareParLaRoute = res.hasHeader('Cache-Control');
  poserLesEntetes(res, {
    'Content-Type': 'text/html; charset=utf-8',
    ...Object.fromEntries(
      Object.entries(entetes).filter(
        ([nom]) => !(cacheDeclareParLaRoute && nom === 'Cache-Control'),
      ),
    ),
  });
  res.send(html);
};

const avecLeSeo = (req: Request, html: string, metadata: SeoMetadataFile | null): string =>
  metadata
    ? injectSeoHead(
        html,
        metadata,
        req.originalUrl,
        buildBaseUrlFromRequest(req, metadata.site.baseUrl),
      )
    : html;

const sendPrerendered = (
  req: Request,
  res: Response,
  input: { urlLocale: string; file: string },
): void => {
  const { urlLocale, file } = input;
  envoyerLeDocument(res, avecLeSeo(req, fs.readFileSync(file, 'utf-8'), loadSeoMetadata()), {
    'Content-Language': urlLocale,
    'Cache-Control': documentCacheControlFor(res.statusCode),
  });
};

const sendCsrShell = (res: Response, input: { urlLocale: string; baseHref: string }): boolean => {
  const { urlLocale, baseHref } = input;
  const shell = loadCsrShell(urlLocale, browserDistFolder);
  if (!shell) return false;
  const withBase = shell.replace(/<base\s+href="[^"]*"\s*\/?>/, `<base href="${baseHref}/" />`);
  envoyerLeDocument(res, withBase, {
    'Content-Language': urlLocale,
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  return true;
};

// publicPath doit pointer vers le dossier de la locale pour que
// CommonEngine trouve les stylesheets hashees (styles-XXXX.css)
// qui sont dans browser/fr/ ou browser/en/, pas browser/.
const ssrPublicPathOf = (urlLocale: string | null): string =>
  urlLocale ? resolve(browserDistFolder, urlLocale) : browserDistFolder;

const renderWithSsr = (
  req: Request,
  res: Response,
  next: NextFunction,
  input: { urlLocale: string | null; baseHref: string },
): void => {
  const { urlLocale, baseHref } = input;
  const { protocol, originalUrl, headers } = req;
  let status = 200;
  commonEngine
    .render({
      bootstrap,
      documentFilePath: resolveIndexHtml(urlLocale),
      url: `${protocol}://${headers.host}${originalUrl}`,
      publicPath: ssrPublicPathOf(urlLocale),
      providers: [
        ...fournisseursDeLApi(req.ip),
        { provide: APP_BASE_HREF, useValue: baseHref },
        {
          provide: HTTP_RESPONSE_STATUS,
          useValue: { set: (code: number) => (status = Math.max(status, code)) },
        },
      ],
    })
    .then((rendered) => {
      res.status(status);
      const metadata = loadSeoMetadata();
      envoyerLeDocument(res, avecLeSeo(req, rendered, metadata), {
        'Content-Language': urlLocale ?? localeParDefaut(metadata),
        'Cache-Control': documentCacheControlFor(status),
      });
    })
    .catch((err) => next(err));
};

app.get('**', (req, res, next) => {
  const { locale, route } = routeSansLocale(req.originalUrl, LOCALES_DU_SITE);
  const urlLocale = locale ?? null;
  const baseHref = urlLocale ? `/${urlLocale}` : '/';
  poserLesEntetes(res, entetesDeLaRoute(route));

  if (urlLocale) {
    const prerendered = prerenderedFileOf(urlLocale, route);
    if (prerendered) {
      sendPrerendered(req, res, { urlLocale, file: prerendered });
      return;
    }
    if (isClientOnlyRoute(route) && sendCsrShell(res, { urlLocale, baseHref })) {
      return;
    }
  }

  renderWithSsr(req, res, next, { urlLocale, baseHref });
});

if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}
