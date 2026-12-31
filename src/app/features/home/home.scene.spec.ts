import { TestBed } from '@angular/core/testing';
import { buildSceneDuLieu } from '../../../testing/factories/scene-du-lieu.factory';
import { pageMontee } from '../../../testing/page/montage-page';
import { RecitDuLieu } from '../../shared/components/cadre/lieu/recit-du-lieu';
import { HomeComponent } from './home.component';

describe('ACC-4 · la scène montre ce que dit l accueil, et l oublie quand on le quitte', () => {
  const page = pageMontee(HomeComponent);

  const ouvrirLaScene = () => {
    const scene = buildSceneDuLieu();
    TestBed.inject(RecitDuLieu).scene.set(scene);
    page.fixture.detectChanges();
    return scene;
  };

  const ecrire = (nom: string): void => {
    const champ = page.racine.querySelector('#nom-sur-l-eau') as HTMLInputElement;
    champ.value = nom;
    champ.dispatchEvent(new Event('input'));
    page.fixture.detectChanges();
  };

  const repondre = (rang: number): void => {
    page.racine.querySelectorAll<HTMLButtonElement>('.choix button')[rang].click();
    page.fixture.detectChanges();
  };

  const montre = (scene: ReturnType<typeof buildSceneDuLieu>) => ({
    nom: scene.ecrireLeNom.calls.mostRecent()?.args[0],
    consigne: scene.choisirLaConsigne.calls.mostRecent()?.args[0],
  });

  it('ACC-4 · le nom et la réponse donnés se voient sur la scène', () => {
    const scene = ouvrirLaScene();
    ecrire(' Camille Durand ');
    repondre(0);

    expect(montre(scene)).toEqual({ nom: 'Camille Durand', consigne: 0 });
  });

  it('ACC-4 · un nom et une réponse donnés avant la scène l attendent', () => {
    ecrire('Camille Durand');
    repondre(1);

    expect(montre(ouvrirLaScene())).toEqual({ nom: 'Camille Durand', consigne: 1 });
  });

  it('ACC-4 · l accueil quitté, la scène ne garde ni le nom ni la réponse', () => {
    const scene = ouvrirLaScene();
    ecrire('Camille Durand');
    repondre(0);
    page.fixture.destroy();

    expect(montre(scene)).toEqual({ nom: '', consigne: null });
  });
});
