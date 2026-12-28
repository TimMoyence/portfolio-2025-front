import { texteDe } from './textes-dom';

export function textesTropPetits(racine: HTMLElement, minimum: number): readonly string[] {
  const agrandissement = racine.getBoundingClientRect().width / racine.offsetWidth;
  return [racine, ...racine.querySelectorAll<HTMLElement>('*')].flatMap((element) => {
    const ecrit = [...element.childNodes].some(
      (noeud) => noeud.nodeType === Node.TEXT_NODE && noeud.textContent?.trim() !== '',
    );
    if (!ecrit || !element.checkVisibility({ visibilityProperty: true })) {
      return [];
    }
    const taille = Number.parseFloat(getComputedStyle(element).fontSize) * agrandissement;
    return taille < minimum - 0.01
      ? [`${element.className} « ${texteDe(element).slice(0, 30)} » ${taille.toFixed(1)} px`]
      : [];
  });
}
