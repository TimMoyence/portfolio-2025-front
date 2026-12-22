export function teintesChaudes(racine: Element): readonly string[] {
  type Canaux = readonly [number, number, number, number];
  const BLANC: Canaux = [255, 255, 255, 1];
  const IMAGES = 'img, picture, video, canvas, iframe, script, style';

  const lire = (valeur: string): Canaux | null => {
    const brut = /^rgba?\(([^)]+)\)$/.exec(valeur)?.[1];
    const srgb = /^color\(srgb ([^)]+)\)$/.exec(valeur)?.[1];
    const lu = brut ?? srgb;
    if (lu === undefined) return null;
    const [r = 0, g = 0, b = 0, a = 1] = lu
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    const echelle = srgb === undefined ? 1 : 255;
    return [r * echelle, g * echelle, b * echelle, a];
  };

  const poser = (dessus: Canaux, dessous: Canaux): Canaux => {
    const melange = (rang: 0 | 1 | 2) => dessus[rang] * dessus[3] + dessous[rang] * (1 - dessus[3]);
    return [melange(0), melange(1), melange(2), 1];
  };

  const estChaude = (couleur: Canaux): boolean => {
    const [r, g, b] = couleur.map(Math.round);
    return r >= g && g >= b && r - b >= 5 && r - b <= 40 && r - g < g - b;
  };

  const parentDe = (element: Element): Element | null => {
    const racineDuNoeud = element.getRootNode();
    return (
      element.assignedSlot ??
      element.parentElement ??
      (racineDuNoeud instanceof ShadowRoot ? racineDuNoeud.host : null)
    );
  };

  const fondDe = (element: Element | null): Canaux => {
    if (element === null) return BLANC;
    const fond = lire(getComputedStyle(element).backgroundColor);
    if (fond !== null && fond[3] === 1) return fond;
    const dessous = fondDe(parentDe(element));
    return fond === null ? dessous : poser(fond, dessous);
  };

  const groupeDe = (element: Element): { opacite: number; derriere: Canaux } => {
    let opacite = 1;
    let premier: Element | null = null;
    for (let e: Element | null = element; e !== null; e = parentDe(e)) {
      const propre = Number(getComputedStyle(e).opacity);
      if (propre < 1) premier = e;
      opacite *= propre;
    }
    return { opacite, derriere: premier === null ? BLANC : fondDe(parentDe(premier)) };
  };

  const couleursDe = (valeur: string): Canaux[] =>
    [...valeur.matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].flatMap(([couleur]) => {
      const lue = lire(couleur);
      return lue !== null && lue[3] > 0 ? [lue] : [];
    });

  const grainDe = (image: string): Canaux[] => {
    if (!image.includes('feTurbulence')) return [];
    const matrice = /values='([^']+)'/.exec(decodeURIComponent(image))?.[1];
    const v = matrice?.trim().split(/\s+/).map(Number) ?? [];
    return v.length === 20 ? [[v[4] * 255, v[9] * 255, v[14] * 255, 1]] : [];
  };

  const bordsDe = (style: CSSStyleDeclaration): Canaux[] =>
    ['top', 'right', 'bottom', 'left']
      .filter((cote) => parseFloat(style.getPropertyValue(`border-${cote}-width`)) > 0)
      .flatMap((cote) => couleursDe(style.getPropertyValue(`border-${cote}-color`)));

  const porteDuTexte = (element: Element): boolean =>
    [...element.childNodes].some(
      (noeud) => noeud.nodeType === Node.TEXT_NODE && (noeud.textContent ?? '').trim() !== '',
    );

  const relevees = new Set<string>();
  const relever = (element: Element, pseudo?: '::before' | '::after'): void => {
    const style = getComputedStyle(element, pseudo);
    if (pseudo !== undefined && (style.content === 'none' || style.content === 'normal')) return;
    const fondDuParent = fondDe(pseudo === undefined ? parentDe(element) : element);
    const fond = poser(lire(style.backgroundColor) ?? [0, 0, 0, 0], fondDuParent);
    const { opacite, derriere } = groupeDe(element);
    const [classe = ''] = (element.getAttribute('class') ?? '').trim().split(/\s+/);
    const nom = `${element.tagName.toLowerCase()}.${classe}${pseudo ?? ''}`;
    const noter = (role: string, couleurs: readonly Canaux[], dessous: Canaux | null): void => {
      for (const couleur of couleurs) {
        const [r, g, b] = dessous === null ? couleur : poser(couleur, dessous);
        const vue = poser([r, g, b, opacite], derriere);
        if (estChaude(vue)) {
          relevees.add(`${role} ${nom} : ${vue.slice(0, 3).map(Math.round).join(', ')}`);
        }
      }
    };
    noter('fond', couleursDe(style.backgroundColor), fondDuParent);
    noter('dégradé', couleursDe(style.backgroundImage), fond);
    noter('grain', grainDe(style.backgroundImage), null);
    noter('bordure', bordsDe(style), fondDuParent);
    noter('ombre', couleursDe(style.boxShadow), null);
    if (pseudo === undefined && porteDuTexte(element)) {
      noter('texte', couleursDe(style.color), fond);
    }
    if (pseudo === undefined && element instanceof SVGGeometryElement) {
      noter('tracé', [...couleursDe(style.fill), ...couleursDe(style.stroke)], fond);
    }
  };

  const parcourir = (element: Element): void => {
    if (element.matches(IMAGES)) return;
    if (element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
      relever(element);
      relever(element, '::before');
      relever(element, '::after');
    }
    for (const enfant of [...element.children, ...(element.shadowRoot?.children ?? [])]) {
      parcourir(enfant);
    }
  };
  parcourir(racine);
  return [...relevees];
}
