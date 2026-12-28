import type { LocaleDuSite } from '../../../../core/config/locale-de-la-page';

const NOMBRE = /^-?\d{1,12}(\.\d+)?$/;
const MILLIERS_ANGLAIS = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/;

function enNotationCourante(serree: string, locale: LocaleDuSite): string {
  if (locale === 'fr') return serree.replace(',', '.');
  return MILLIERS_ANGLAIS.test(serree) ? serree.replaceAll(',', '') : serree;
}

export function lireNombre(saisie: string, locale: LocaleDuSite): number | null {
  const serree = saisie.replace(/\s/g, '').replace('−', '-');
  if (serree === '') return null;
  const normale = enNotationCourante(serree, locale);
  return NOMBRE.test(normale) ? Number(normale) + 0 : Number.NaN;
}

const arrondir = (valeur: number, decimales: number): number =>
  Math.round(valeur * 10 ** decimales) / 10 ** decimales + 0;

const formater = (
  valeur: number,
  locale: LocaleDuSite,
  options: Intl.NumberFormatOptions,
): string => new Intl.NumberFormat(locale, options).format(valeur).replace('-', '−');

export function enEuros(montant: number, locale: LocaleDuSite): string {
  const centimes = arrondir(montant, 2);
  const decimales = Number.isInteger(centimes) ? 0 : 2;
  return formater(centimes, locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

export const enPourcentage = (part: number, locale: LocaleDuSite): string =>
  formater(arrondir(part, 3), locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
