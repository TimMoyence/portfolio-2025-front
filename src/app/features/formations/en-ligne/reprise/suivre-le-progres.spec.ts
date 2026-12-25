import { Component, signal } from '@angular/core';
import { monterAvecRouteur } from '../../../../../testing/page/montage-page';
import { textes } from '../../../../../testing/texte/textes-dom';
import { BilanComponent } from '../bilan/bilan.component';
import { CONTENUS } from '../contenus/contenus';
import { garderLeProgres, type Lecture, lireLeProgres, PROGRES_NEUF } from './progres';
import { suivreLeProgres } from './suivre-le-progres';

const LECTURE: Lecture = {
  slug: 'prompt-grand-public',
  contenu: CONTENUS['prompt-grand-public'],
  passe: 1,
};

@Component({ standalone: true, template: '' })
class PageSuivieComponent {
  readonly lecture = signal(LECTURE);
  readonly affichee = signal<number | null>(null);
  readonly progres = suivreLeProgres(this.lecture, this.affichee);
}

function pageSuivie(): {
  readonly page: PageSuivieComponent;
  readonly afficher: (etape: number) => void;
} {
  const fixture = monterAvecRouteur(PageSuivieComponent);
  const afficher = (etape: number): void => {
    fixture.componentInstance.affichee.set(etape);
    fixture.detectChanges();
  };
  fixture.detectChanges();
  return { page: fixture.componentInstance, afficher };
}

describe('suivre le progrès d’une page', () => {
  it('retient l’étape la plus loin, jamais un retour en arrière', () => {
    const { page, afficher } = pageSuivie();
    for (const etape of [4, 2]) afficher(etape);

    expect(page.progres().etape).toBe(4);
    expect(lireLeProgres(LECTURE).etape).toBe(4);
  });

  it('ouvre sur une étape plus proche que la dernière gardée → la garde', () => {
    garderLeProgres(LECTURE.slug, { ...PROGRES_NEUF, etape: 6 });
    const { page, afficher } = pageSuivie();
    afficher(3);

    expect(page.progres().etape).toBe(6);
    expect(lireLeProgres(LECTURE).etape).toBe(6);
  });

  it('Départ affiché → rien de gardé', () => {
    pageSuivie().afficher(1);

    expect(localStorage.length).toBe(0);
  });
});

describe('le bilan lit le progrès', () => {
  it('progrès neuf → tout reste à faire, aucun critère', () => {
    const racine = monterAvecRouteur(BilanComponent, { lecture: LECTURE, progres: PROGRES_NEUF })
      .nativeElement as HTMLElement;

    expect(new Set(textes(racine, '.points strong'))).toEqual(new Set(['Pas encore fait']));
    expect(racine.querySelector('.criteres')).toBeNull();
  });
});
