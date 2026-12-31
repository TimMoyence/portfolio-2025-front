const IMAGE_FLUIDE = 1000 / 60;
const IMAGE_TROP_LENTE = 21;
const IMAGE_PENIBLE = 50;
const DUREE_A_MESURER = 1200;
const PAUSE = 1000;
const IMAGES_AU_MOINS = 4;

const mediane = (durees: readonly number[]): number =>
  [...durees].sort((a, b) => a - b)[Math.floor(durees.length / 2)];

export class Finesse {
  private durees: number[] = [];
  private total = 0;
  private pause = false;

  constructor(public valeur: number) {}

  oublier(): void {
    this.durees = [];
    this.total = 0;
    this.pause = false;
  }

  baisseApres(duree: number): boolean {
    if (duree > PAUSE && !this.pause) {
      this.oublier();
      this.pause = true;
      return false;
    }
    const vecue = Math.min(duree, PAUSE);
    this.durees.push(vecue);
    this.total += vecue;
    if (this.durees.length < IMAGES_AU_MOINS || this.total < DUREE_A_MESURER) return false;
    const habituelle = mediane(this.durees);
    this.oublier();
    const auMoins = habituelle > IMAGE_PENIBLE ? 0.5 : 0.8;
    if (habituelle <= IMAGE_TROP_LENTE || this.valeur <= auMoins) return false;
    this.valeur = Math.max(auMoins, this.valeur * Math.sqrt(IMAGE_FLUIDE / habituelle));
    return true;
  }
}
