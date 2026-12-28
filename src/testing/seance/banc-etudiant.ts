import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import type { CoursContent } from '../../cours/content/types';
import { clearIdentity } from '../../cours/runtime/core/participant/identity';
import type { EtatSession } from '../../cours/runtime/core/reseau/sync';
import type { FormationsPort, RetourBrique } from '../../app/core/ports/formations.port';
import { FORMATIONS_PORT } from '../../app/core/ports/formations.port';
import { CREATEUR_FLUX } from '../../app/features/cours/cours-flux.token';
import { CoursEtudiantComponent } from '../../app/features/cours/etudiant/cours-etudiant.component';
import { SlideActivityComponent } from '../../app/shared/slides/session/activite/slide-activity.component';
import type { EvenementBrique } from '../../app/shared/slides/session/contrat-hote';
import { lireMarque } from '../dom/marqueurs-dom';
import { figerLesHorloges } from '../environnement/horloge-simulee';
import {
  buildRattachement,
  createFormationsPortStub,
} from '../factories/formations/formations.factory';
import { createFluxDouble, type FluxDouble } from '../factories/formations/hors-ligne/sync.factory';
import { setupTestBed } from '../setup-test-bed';
import { diffuserSurLaVue, stabiliserLaVue } from './vue-de-seance';

const ATTENTE_DU_FORMULAIRE_MS = 1_200;
const SAISIE: Readonly<Record<string, string>> = {
  code: '1234',
  prenom: 'Lea',
  nom: 'Dubois',
  email: 'lea.dubois@example.com',
};

export interface BancEtudiant {
  readonly port: jasmine.SpyObj<FormationsPort>;
  readonly flux: FluxDouble;
  readonly fixture: ComponentFixture<CoursEtudiantComponent>;
  readonly servir: (etat: Partial<EtatSession>) => Promise<void>;
  readonly cliquer: (marque: string) => Promise<void>;
  readonly texte: (marque: string) => string | null;
}

export async function preparerLePoste(port: FormationsPort, flux: FluxDouble): Promise<void> {
  await setupTestBed({
    router: true,
    imports: [CoursEtudiantComponent],
    providers: [
      { provide: FORMATIONS_PORT, useValue: port },
      { provide: CREATEUR_FLUX, useValue: flux.fabrique },
    ],
  }).compileComponents();
}

export function soumettreLEntree(
  formulaire: HTMLElement | null,
  valeurs: readonly (readonly [string, string])[],
): void {
  for (const [nom, valeur] of valeurs) {
    const champ = formulaire?.querySelector<HTMLInputElement>(`[name="${nom}"]`);
    if (champ) {
      champ.value = valeur;
    }
  }
  formulaire?.dispatchEvent(new Event('submit'));
}

export async function entrerEnSeance(
  sujet: CoursContent,
  etat: Partial<EtatSession>,
  regler: (port: jasmine.SpyObj<FormationsPort>) => void = () => undefined,
): Promise<BancEtudiant> {
  localStorage.clear();
  clearIdentity();
  const port = createFormationsPortStub();
  port.rejoindre.and.returnValue(of(buildRattachement()));
  port.lireSujet.and.returnValue(of(sujet));
  regler(port);
  const flux = createFluxDouble();
  await preparerLePoste(port, flux);
  figerLesHorloges(Date.now());
  try {
    const fixture = TestBed.createComponent(CoursEtudiantComponent);
    fixture.detectChanges();
    const formulaire = lireMarque(fixture, 'etudiant-entree');
    soumettreLEntree(formulaire, Object.entries(SAISIE));
    jasmine.clock().tick(ATTENTE_DU_FORMULAIRE_MS);
    await stabiliserLaVue(fixture);
    const servir = async (suivant: Partial<EtatSession>): Promise<void> => {
      diffuserSurLaVue(flux, fixture, { etat: 'en_cours', ...suivant });
      await stabiliserLaVue(fixture);
    };
    await servir(etat);
    return {
      port,
      flux,
      fixture,
      servir,
      cliquer: async (marque) => {
        lireMarque(fixture, marque)?.click();
        await stabiliserLaVue(fixture);
      },
      texte: (marque) => lireMarque(fixture, marque)?.textContent?.trim() ?? null,
    };
  } finally {
    jasmine.clock().uninstall();
  }
}

export async function emettreDepuisLEcran(
  { fixture }: BancEtudiant,
  evenement: EvenementBrique,
): Promise<void> {
  fixture.debugElement
    .query(By.directive(SlideActivityComponent))
    .triggerEventHandler('evenement', evenement);
  await stabiliserLaVue(fixture);
}

export function retoursPoses({ fixture }: BancEtudiant, ecranId: string): readonly RetourBrique[] {
  const ecran = fixture.debugElement.query(By.directive(SlideActivityComponent))
    .componentInstance as SlideActivityComponent;
  return ecran.retours().get(ecranId) ?? [];
}
