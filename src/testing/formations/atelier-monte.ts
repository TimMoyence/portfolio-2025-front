import { LOCALE_ID, type Provider } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import type { SlugDeFormation } from '../../app/core/config/formations/formations-en-ligne';
import { ATELIER_PORT, type AtelierPort } from '../../app/core/ports/atelier.port';
import { AtelierComponent } from '../../app/features/formations/en-ligne/atelier/atelier.component';
import { setupTestBed } from '../setup-test-bed';
import { texteDe } from '../texte/textes-dom';

const PAS_D_ATTENTE_MS = 5;
const ESSAIS_D_ATTENTE = 300;

export const REPONSE_VALIDE =
  'Garde un message seulement s’il porte un lien vers l’article, sinon écarte-le.';

export function ecrireLaReponse(
  atelier: HTMLElement | undefined,
  reponse: string = REPONSE_VALIDE,
): void {
  const zone = atelier?.querySelector('textarea');
  if (!zone) return;
  zone.value = reponse;
  zone.dispatchEvent(new Event('input'));
}

export interface AtelierMonte {
  readonly fixture: ComponentFixture<AtelierComponent>;
  readonly racine: HTMLElement;
  readonly champ: () => HTMLTextAreaElement | null;
  readonly bouton: () => HTMLButtonElement | null;
  readonly corrige: () => HTMLDetailsElement | null;
  readonly texte: () => string;
  readonly ecrire: (reponse: string) => void;
  readonly envoyer: () => void;
  readonly jusqua: (condition: () => boolean) => Promise<void>;
  readonly envoyerJusquALAvis: () => Promise<void>;
}

export async function attendreQue(
  fixture: ComponentFixture<unknown>,
  condition: () => boolean,
): Promise<void> {
  for (let essai = 0; essai < ESSAIS_D_ATTENTE && !condition(); essai += 1) {
    await new Promise((resoudre) => setTimeout(resoudre, PAS_D_ATTENTE_MS));
    fixture.detectChanges();
  }
}

export function monterLAtelier(
  providers: readonly Provider[],
  slug: SlugDeFormation = 'automatiser-avec-ia',
): AtelierMonte {
  const fixture = setupTestBed({
    router: true,
    imports: [AtelierComponent],
    providers: [{ provide: LOCALE_ID, useValue: 'fr' }, ...providers],
  }).createComponent(AtelierComponent);
  fixture.componentRef.setInput('slug', slug);
  fixture.detectChanges();
  const racine = fixture.nativeElement as HTMLElement;
  const champ = () => racine.querySelector('textarea');
  const bouton = () => racine.querySelector<HTMLButtonElement>('button[type="submit"]');
  const texte = () => texteDe(racine);
  const envoyer = () => {
    bouton()?.click();
    fixture.detectChanges();
  };
  const jusqua = (condition: () => boolean) => attendreQue(fixture, condition);
  return {
    fixture,
    racine,
    champ,
    bouton,
    corrige: () => racine.querySelector('details'),
    texte,
    ecrire: (reponse) => {
      ecrireLaReponse(racine, reponse);
      fixture.detectChanges();
    },
    envoyer,
    jusqua,
    envoyerJusquALAvis: () => {
      envoyer();
      return jusqua(() => texte().includes('Réussi'));
    },
  };
}

export const monterAvecLePort = (port: AtelierPort, slug?: SlugDeFormation): AtelierMonte =>
  monterLAtelier([{ provide: ATELIER_PORT, useValue: port }], slug);
