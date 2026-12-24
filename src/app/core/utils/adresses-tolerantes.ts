import { DefaultUrlSerializer, type UrlTree } from '@angular/router';

export class AdressesTolerantes extends DefaultUrlSerializer {
  override parse(adresse: string): UrlTree {
    try {
      return super.parse(adresse);
    } catch {
      const [chemin, ...fragment] = adresse.split('#');
      return super.parse(`${chemin}#${encodeURIComponent(fragment.join('#'))}`);
    }
  }
}
