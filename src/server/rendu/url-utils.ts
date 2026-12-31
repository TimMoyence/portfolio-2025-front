import type express from 'express';
import { LOCALES_DU_SITE } from '../../app/core/config/locales';
import {
  buildLocalizedPath,
  normalizePath,
  routeSansLocale,
} from '../../app/core/seo/pages/chemins';
import { URL_DU_SITE } from '../../app/core/seo/pages/nom-du-site';

const NON_RESERVE_ENCODE = /%(?:3\d|4[1-9A-F]|5[\dAF]|6[1-9A-F]|7[\dAE]|2[DE])/gi;

const commeLeMoteurSsr = (path: string): string =>
  new URL(path.replace(NON_RESERVE_ENCODE, decodeURIComponent), URL_DU_SITE).pathname;

export const cheminCanonique = (path: string): string => {
  const replie = commeLeMoteurSsr(path.replace(/\/{2,}/g, '/')).replace(/\/index\.html$/, '/');
  const { locale, route } = routeSansLocale(replie, LOCALES_DU_SITE);
  if (locale !== undefined && route === '/') return buildLocalizedPath(locale, route);
  return normalizePath(replie);
};

const decode = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

const resoudre = (path: string): string => {
  const segments: string[] = [];
  for (const segment of path.split('/')) {
    if (segment === '..') segments.pop();
    else if (segment !== '' && segment !== '.') segments.push(segment);
  }
  return `/${segments.join('/')}${path.endsWith('/') ? '/' : ''}`;
};

const RESSOURCE = /^\/(?:(?:fr|en)\/)?assets\//;

export const demandeUnDocument = (path: string): boolean => {
  const servi = resoudre(decode(path));
  return !RESSOURCE.test(servi) && /\.html$/i.test(servi);
};

export const LONGUEUR_MAX_D_UNE_URL = 2048;

const CARACTERES_REFUSES_DANS_LE_CHEMIN = /[;()\\]/;

export const urlRefusee = (urlOriginale: string): boolean => {
  if (urlOriginale.length > LONGUEUR_MAX_D_UNE_URL) return true;
  const [chemin = ''] = urlOriginale.split('?', 1);
  return CARACTERES_REFUSES_DANS_LE_CHEMIN.test(chemin);
};

export const ALLOWED_HOSTS = [
  'asilidesign.fr',
  'www.asilidesign.fr',
  'localhost',
  '127.0.0.1',
  'portfolio-web-fr',
  'portfolio-web-en',
] as const;

const ALLOWED_HOSTS_SET = new Set<string>(ALLOWED_HOSTS.map((h) => h.toLowerCase()));

const HOTE_ET_PORT = /^([^:]+)(?::\d{1,5})?$/;

const isAllowedHost = (host: string | undefined): host is string => {
  const bareHost = HOTE_ET_PORT.exec(host ?? '')?.[1];
  return bareHost !== undefined && ALLOWED_HOSTS_SET.has(bareHost.toLowerCase());
};

const firstAllowedHost = (...candidates: (string | undefined)[]): string | undefined =>
  candidates.find(isAllowedHost);

const premiereValeurTransmise = (req: express.Request, entete: string): string | undefined =>
  (req.headers[entete] as string | undefined)?.split(',')[0]?.trim();

export const buildBaseUrlFromRequest = (req: express.Request, fallback?: string): string => {
  const forwardedProto = premiereValeurTransmise(req, 'x-forwarded-proto')?.toLowerCase();
  const forwardedHost = premiereValeurTransmise(req, 'x-forwarded-host');
  const rawHost = req.get('host');

  const host = firstAllowedHost(forwardedHost, rawHost);

  if (host) {
    const protocol =
      forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : req.protocol;
    return `${protocol}://${host}`;
  }

  return fallback ?? URL_DU_SITE;
};
