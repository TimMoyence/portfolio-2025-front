import { estTexteNonVide } from '../../core/texte/valeurs';
import { estUnRefus } from '../../core/envoi/etat-libre';
import { FpEnvoi } from '../contenu';
import { lireTextes } from '../retours';

interface ReactionsDeZone {
  readonly apresSaisie?: () => void;
  readonly aLaSortie?: (cle: string) => void;
}

export abstract class FpRedaction<
  Contenu extends { readonly id: string },
> extends FpEnvoi<Contenu> {
  private textes: Readonly<Record<string, string>> = {};
  private envoyes: Readonly<Record<string, string>> = {};
  protected gardes: Readonly<Record<string, string>> = {};
  protected etats: Readonly<Partial<Record<string, string>>> = {};

  protected abstract readonly cleDuBrouillon: string;

  protected reprendreLeBrouillon(brouillon: Readonly<Record<string, unknown>>): boolean {
    this.textes = lireTextes(brouillon[this.cleDuBrouillon]);
    return true;
  }

  protected effacerLaSaisie(): void {
    this.textes = {};
    this.envoyes = {};
  }

  protected repartirDesTextes(textes: Readonly<Record<string, string>>): void {
    this.textes = { ...textes };
  }

  set textesGardes(valeur: Readonly<Record<string, string>>) {
    this.gardes = valeur;
    this.apresLesGardes();
    this.refreshSiConnecte();
  }

  get textesGardes(): Readonly<Record<string, string>> {
    return this.gardes;
  }

  set etatsDesEnvois(valeur: Readonly<Partial<Record<string, string>>>) {
    const affiches = this.etatsAffiches();
    this.etats = valeur;
    if (this.etatsAffiches() !== affiches) {
      this.refreshSiConnecte();
    }
  }

  protected etatsAffiches(): string {
    return JSON.stringify(this.etats);
  }

  get etatsDesEnvois(): Readonly<Partial<Record<string, string>>> {
    return this.etats;
  }

  protected refusParmi(cles: readonly string[]): string | undefined {
    return cles.map((cle) => this.etats[cle]).find(estUnRefus);
  }

  protected apresLesGardes(): void {
    const saisis = Object.entries(this.textes).filter(([, texte]) => estTexteNonVide(texte));
    this.textes = { ...this.gardes, ...Object.fromEntries(saisis) };
  }

  protected texteDe(cle: string): string {
    return this.textes[cle] ?? '';
  }

  protected envoyerLesTextes(
    cles: readonly string[],
    cleDuRefus: string,
    evenement: string,
    detail: (textes: Record<string, string>) => Readonly<Record<string, unknown>>,
  ): void {
    if (cles.length === 0 || this.verrouille()) {
      return;
    }
    if (cles.some((cle) => !estTexteNonVide(this.texteDe(cle)))) {
      this.refuserLEnvoi(this.texte(cleDuRefus));
      return;
    }
    const textes = Object.fromEntries(cles.map((cle) => [cle, this.texteDe(cle)]));
    this.retenirLEnvoi(textes);
    this.conclureLEnvoi(evenement, detail(textes));
  }

  protected retenirLEnvoi(textes: Readonly<Record<string, string>>): void {
    this.envoyes = { ...this.envoyes, ...textes };
  }

  protected texteEnvoye(cle: string): string {
    return this.gardes[cle] ?? this.envoyes[cle] ?? this.texteDe(cle);
  }

  protected noter(cle: string, valeur: string): void {
    this.textes = { ...this.textes, [cle]: valeur };
    this.signalerLeBrouillon({ [this.cleDuBrouillon]: this.textes });
  }

  protected brancherLesZones(
    racine: ShadowRoot,
    attribut: string,
    verrouille: boolean,
    reactions: ReactionsDeZone = {},
  ): void {
    for (const zone of racine.querySelectorAll<HTMLTextAreaElement>(`textarea[${attribut}]`)) {
      const cle = zone.getAttribute(attribut) ?? '';
      zone.disabled = verrouille;
      zone.addEventListener('input', () => {
        this.noter(cle, zone.value);
        reactions.apresSaisie?.();
      });
      const quitter = reactions.aLaSortie;
      if (quitter !== undefined) {
        zone.addEventListener('change', () => quitter(cle));
      }
    }
  }
}
