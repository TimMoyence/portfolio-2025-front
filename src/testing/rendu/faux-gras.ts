export function fauxGras(racine: Element): readonly string[] {
  return [racine, ...racine.querySelectorAll('*')]
    .filter((element) =>
      [...element.childNodes].some(
        (noeud) => noeud.nodeType === Node.TEXT_NODE && noeud.textContent?.trim(),
      ),
    )
    .map((element) => ({ element, style: getComputedStyle(element) }))
    .filter(
      ({ style }) =>
        style.fontFamily.startsWith('"Instrument Serif"') && style.fontWeight !== '400',
    )
    .map(
      ({ element, style }) =>
        `${element.className || element.tagName.toLowerCase()} → ${style.fontWeight}`,
    );
}
