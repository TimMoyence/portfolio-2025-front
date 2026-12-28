const largeurServie = (url: string): Promise<number> =>
  new Promise((resoudre) => {
    const image = new Image();
    image.onload = () => resoudre(image.naturalWidth);
    image.onerror = () => resoudre(0);
    image.src = url;
  });

export const largeursServies = (
  annonces: readonly (readonly [url: string, largeur: number])[],
): Promise<readonly (readonly [url: string, largeur: number])[]> =>
  Promise.all(annonces.map(async ([url]) => [url, await largeurServie(url)] as const));
