import type { ComponentFixture } from '@angular/core/testing';

const temoinRedessine = document.createElement('i');
temoinRedessine.style.cssText =
  'position:fixed;top:0;left:0;width:1px;height:1px;pointer-events:none;background:rgb(0 0 0 / 1%)';

function changerUnPixel(): void {
  if (!temoinRedessine.isConnected) {
    document.documentElement.appendChild(temoinRedessine);
  }
  temoinRedessine.style.width = temoinRedessine.style.width === '1px' ? '2px' : '1px';
}

export function uneImage(): Promise<void> {
  changerUnPixel();
  return new Promise((suite) => requestAnimationFrame(() => suite()));
}

export async function rendreALaLargeur(
  fixture: ComponentFixture<unknown>,
  largeur: string,
): Promise<void> {
  (fixture.nativeElement as HTMLElement).style.width = largeur;
  for (let image = 0; image < 3; image += 1) {
    await uneImage();
    fixture.detectChanges();
  }
}

export async function deuxImages(): Promise<void> {
  await uneImage();
  await uneImage();
}

export function empreinteSurDeuxImages(mesurer: () => string): () => string {
  let precedente: string | null = null;
  return () => {
    const lue = mesurer();
    const avant = precedente ?? lue;
    precedente = lue;
    return avant < lue ? `${avant}~${lue}` : `${lue}~${avant}`;
  };
}

const IMAGES_STABLES = 2;

export async function attendreQueLaMiseEnPageSePose(
  nom: string,
  empreinte: () => string,
  rafraichir: () => Promise<void>,
  images: number,
): Promise<void> {
  let lue = empreinte();
  let stables = 0;
  for (let image = 0; image < images; image += 1) {
    const avant = lue;
    await uneImage();
    await rafraichir();
    lue = empreinte();
    stables = lue === avant ? stables + 1 : 0;
    if (stables === IMAGES_STABLES) {
      return;
    }
  }
  throw new Error(`mise en page non posée après ${images} images, ${nom} : ${lue}`);
}
