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
  '/projets/asilidesign': '/fr/projets',
  '/fr/projets/asilidesign': '/fr/projets',
  '/en/projets/asilidesign': '/en/projets',
  '/formations/b3-01-donnee-brute-decision': '/fr/formations/cours',
  '/fr/formations/b3-01-donnee-brute-decision': '/fr/formations/cours',
  '/en/formations/b3-01-donnee-brute-decision': '/en/formations/cours',
  '/formations/b3-02-formules-et-ia-analyste': '/fr/formations/cours',
  '/fr/formations/b3-02-formules-et-ia-analyste': '/fr/formations/cours',
  '/en/formations/b3-02-formules-et-ia-analyste': '/en/formations/cours',
  '/formations/b3-03-traitement-de-texte': '/fr/formations/cours',
  '/fr/formations/b3-03-traitement-de-texte': '/fr/formations/cours',
  '/en/formations/b3-03-traitement-de-texte': '/en/formations/cours',
  '/formations/b3-04-publipostage': '/fr/formations/cours',
  '/fr/formations/b3-04-publipostage': '/fr/formations/cours',
  '/en/formations/b3-04-publipostage': '/en/formations/cours',
};

const PERMANENT_SUBTREE_REDIRECTS: Readonly<Record<string, string>> = {
  '/formations/ia-solopreneurs': '/fr/formations/automatiser-avec-ia',
  '/fr/formations/ia-solopreneurs': '/fr/formations/automatiser-avec-ia',
  '/en/formations/ia-solopreneurs': '/en/formations/automatiser-avec-ia',
  '/atelier': '/fr/projets',
  '/fr/atelier': '/fr/projets',
  '/en/atelier': '/en/projets',
};

const normalizeForLookup = (path: string): string => cheminCanonique(path).toLowerCase();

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

export const redirigerLesPagesRetirees: express.RequestHandler = (req, res, next) => {
  const target = resolveRedirect(req.path);
  if (!target) {
    next();
    return;
  }
  res.redirect(301, target);
};
