export const tailleServie = (url: string): Promise<readonly [largeur: number, hauteur: number]> =>
  new Promise((resoudre) => {
    const image = new Image();
    image.onload = () => resoudre([image.naturalWidth, image.naturalHeight]);
    image.onerror = () => resoudre([0, 0]);
    image.src = url;
  });

export const largeursServies = (
  annonces: readonly (readonly [url: string, largeur: number])[],
): Promise<readonly (readonly [url: string, largeur: number])[]> =>
  Promise.all(annonces.map(async ([url]) => [url, (await tailleServie(url))[0]] as const));
