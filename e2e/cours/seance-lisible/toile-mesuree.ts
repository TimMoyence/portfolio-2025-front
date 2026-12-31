import type { Page } from '@playwright/test';

export interface ToileMesuree {
  readonly texteCourant: number;
  readonly largeur: number;
  readonly coupes: readonly string[];
}

export const PART_LISIBLE = 1 / 40;

const toilePosee = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    const IMAGES_EGALES_DE_SUITE = 10;
    const etat = (): string => {
      const contenu = document.querySelector<HTMLElement>("[data-testid='cours-contenu']");
      const echelle = contenu === null ? '' : getComputedStyle(contenu).transform;
      return `${echelle} ${contenu?.offsetHeight} ${document.fonts.status}`;
    };
    let precedent = '';
    let egales = 0;
    while (egales < IMAGES_EGALES_DE_SUITE) {
      await new Promise(requestAnimationFrame);
      const courant = etat();
      egales = courant === precedent && courant.endsWith('loaded') ? egales + 1 : 0;
      precedent = courant;
    }
  });

export async function mesurerLaToile(
  page: Page,
  { defilementAdmis = false } = {},
): Promise<ToileMesuree> {
  await toilePosee(page);
  return page.evaluate((defilementAdmis) => {
    const toile = document.querySelector("[data-testid='cours-toile']");
    const contenu = document.querySelector("[data-testid='cours-contenu']");
    if (toile === null || contenu === null) {
      throw new Error('aucune toile affichée');
    }
    const cadre = toile.getBoundingClientRect();

    const porteur = (noeud: Node): Element | null => {
      const racine = noeud.getRootNode();
      return noeud.parentElement ?? (racine instanceof ShadowRoot ? racine.host : null);
    };
    const textesDe = (racine: ParentNode): Text[] =>
      [...racine.childNodes].flatMap((noeud) => {
        if (noeud instanceof Text) {
          return noeud.data.trim() === '' ? [] : [noeud];
        }
        return noeud instanceof Element && noeud.tagName !== 'STYLE'
          ? [...textesDe(noeud), ...(noeud.shadowRoot === null ? [] : textesDe(noeud.shadowRoot))]
          : [];
      });
    const echelleDe = (element: Element): number => {
      if (element instanceof SVGGraphicsElement) {
        return element.getScreenCTM()?.a ?? 1;
      }
      const mesure =
        element instanceof HTMLElement && element.offsetWidth > 0
          ? element
          : (contenu as HTMLElement);
      return mesure.getBoundingClientRect().width / mesure.offsetWidth;
    };
    const deborde = (boites: readonly DOMRect[], depart: Element): boolean => {
      for (let element: Element | null = depart; element !== null; element = porteur(element)) {
        const { overflowX, overflowY } = getComputedStyle(element);
        if (defilementAdmis && /auto|scroll/.test(overflowX + overflowY)) {
          return false;
        }
        const bord = element.getBoundingClientRect();
        if (
          (overflowX !== 'visible' || overflowY !== 'visible') &&
          boites.some(
            ({ left, right, top, bottom }) =>
              left < bord.left - 2 ||
              right > bord.right + 2 ||
              top < bord.top - 3 ||
              bottom > bord.bottom + 3,
          )
        ) {
          return true;
        }
        if (element === toile) {
          return (
            defilementAdmis &&
            boites.some(({ left, right }) => left < bord.left - 2 || right > bord.right + 2)
          );
        }
      }
      return false;
    };

    const lus = textesDe(contenu).flatMap((texte) => {
      const element = porteur(texte);
      const etendue = document.createRange();
      etendue.selectNodeContents(texte);
      const boites = [...etendue.getClientRects()].filter(
        ({ width, height }) => width > 1 && height > 1,
      );
      if (
        element === null ||
        boites.length === 0 ||
        getComputedStyle(element).clipPath !== 'none' ||
        !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      ) {
        return [];
      }
      return [
        {
          mots: texte.data.trim(),
          taille: Number.parseFloat(getComputedStyle(element).fontSize) * echelleDe(element),
          boites,
          coupe: deborde(boites, element),
        },
      ];
    });

    const parTaille = [...lus].sort((a, b) => a.taille - b.taille);
    const moitie = parTaille.reduce((somme, { mots }) => somme + mots.length, 0) / 2;
    let lettres = 0;
    const mediane = parTaille.find(({ mots }) => (lettres += mots.length) >= moitie);
    const boites = lus.flatMap((texte) => texte.boites);
    return {
      texteCourant: (mediane?.taille ?? 0) / cadre.height,
      largeur:
        (Math.max(...boites.map(({ right }) => right)) -
          Math.min(...boites.map(({ left }) => left))) /
        cadre.width,
      coupes: lus.filter(({ coupe }) => coupe).map(({ mots }) => mots.slice(0, 60)),
    };
  }, defilementAdmis);
}
