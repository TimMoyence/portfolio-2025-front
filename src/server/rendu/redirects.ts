import type express from 'express';
import { cheminCanonique } from './url-utils';

/**
 * Table des redirections HTTP permanentes (301) servies par le serveur Express.
 *
 * Ces URLs ont ete indexees puis retirees ou renommees : elles doivent renvoyer
 * un vrai 301 au niveau HTTP. Les `redirectTo` declares dans le router Angular
 * ne suffisent pas : le SSR les resout en interne et renverrait un 200 portant
 * le contenu de la cible a l'ancienne URL — un duplicata indexable sans
 * canonical, puisque l'ancienne URL n'a plus d'entree dans seo-metadata.json.
 */
export const PERMANENT_REDIRECTS: Readonly<Record<string, string>> = {
  '/home': '/fr/',
  '/fr/home': '/fr/',
  '/en/home': '/en/',
  '/client-project': '/fr/projets',
  '/fr/client-project': '/fr/projets',
  '/en/client-project': '/en/projets',
  '/commonbudgettm': '/fr/',
  '/fr/commonbudgettm': '/fr/',
  '/en/commonbudgettm': '/en/',
  '/cookie-settings': '/fr/privacy',
  '/fr/cookie-settings': '/fr/privacy',
  '/en/cookie-settings': '/en/privacy',
  '/cours/demo': '/fr/formations',
  '/fr/cours/demo': '/fr/formations',
  '/en/cours/demo': '/en/formations',
  '/formations/b2-02-serie-statistique-une-variable': '/fr/formations/b2-02-series-statistiques',
  '/fr/formations/b2-02-serie-statistique-une-variable': '/fr/formations/b2-02-series-statistiques',
  '/en/formations/b2-02-serie-statistique-une-variable': '/en/formations/b2-02-series-statistiques',
  '/formations/automatiser-avec-ia/toolkit': '/fr/formations/automatiser-avec-ia',
  '/fr/formations/automatiser-avec-ia/toolkit': '/fr/formations/automatiser-avec-ia',
  '/en/formations/automatiser-avec-ia/toolkit': '/en/formations/automatiser-avec-ia',
  '/formations/audit-seo-diy/toolkit': '/fr/formations/audit-seo-diy',
  '/fr/formations/audit-seo-diy/toolkit': '/fr/formations/audit-seo-diy',
  '/en/formations/audit-seo-diy/toolkit': '/en/formations/audit-seo-diy',
  '/projets/innovmind': '/fr/projets/musaium',
  '/fr/projets/innovmind': '/fr/projets/musaium',
  '/en/projets/innovmind': '/en/projets/musaium',
};

const PERMANENT_SUBTREE_REDIRECTS: Readonly<Record<string, string>> = {
  '/atelier': '/fr/projets',
  '/fr/atelier': '/fr/projets',
  '/en/atelier': '/en/projets',
};

export const REDIRECT_SOURCES: string[] = Object.keys(PERMANENT_REDIRECTS);

const SUBTREE_SOURCES: string[] = Object.keys(PERMANENT_SUBTREE_REDIRECTS).flatMap((racine) => [
  racine,
  `${racine}/*`,
]);

/**
 * Reproduit le matching d'Express, configure par defaut en
 * `case sensitive routing: false` et `strict routing: false` : `/HOME` et
 * `/home/` atteignaient deja les handlers `app.get("/home")` d'origine.
 */
const normalizeForLookup = (path: string): string => cheminCanonique(path.toLowerCase());

const resolveSubtreeRedirect = (path: string): string | null => {
  const racine = Object.keys(PERMANENT_SUBTREE_REDIRECTS).find(
    (candidate) => path === candidate || path.startsWith(`${candidate}/`),
  );
  return racine ? PERMANENT_SUBTREE_REDIRECTS[racine] : null;
};

export const resolveRedirect = (path: string): string | null => {
  const normalized = normalizeForLookup(path);
  return PERMANENT_REDIRECTS[normalized] ?? resolveSubtreeRedirect(normalized);
};

export const registerPermanentRedirects = (app: express.Application): void => {
  app.get([...REDIRECT_SOURCES, ...SUBTREE_SOURCES], (req, res, next) => {
    const target = resolveRedirect(req.path);
    if (!target) {
      next();
      return;
    }
    res.redirect(301, target);
  });
};
