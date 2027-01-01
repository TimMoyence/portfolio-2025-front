import { texteDe } from '../../../../../testing/texte/textes-dom';
import { Component, PLATFORM_ID } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { rendreLHoteNavigateur } from '../../../../../testing/page/montage-page';
import {
  decrireRenduServeur,
  decrireSectionAsili,
} from '../../../../../testing/page/section-asili';
import { AsiliHeroComponent, type MorceauDeTitre } from './asili-hero.component';

const LEAD = 'Je crée le site des artisans, commerces et indépendants.';

function attachSoGetComputedStyleAppliesTheCascade(fixture: ComponentFixture<unknown>): void {
  document.body.appendChild(fixture.nativeElement);
}

describe('AsiliHeroComponent', () => {
  let fixture: ComponentFixture<AsiliHeroComponent>;
  const monter = decrireSectionAsili(AsiliHeroComponent, { titre: [{ texte: 'Titre' }] });

  function setup(): void {
    fixture = monter();
  }

  it("affiche l'accroche fournie", () => {
    setup();
    fixture.componentRef.setInput('lead', LEAD);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe(LEAD);
  });

  it('sans accroche, ne laisse aucun paragraphe vide', () => {
    setup();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p')).toBeNull();
  });

  for (const [titre, longue] of [
    ['Vingt-deux signes, pile', true],
    ['Vingt-deux signes pile', false],
  ] as const) {
    it(`un titre de ${titre.length} signes ${longue ? 'réduit' : 'garde'} sa taille`, () => {
      setup();
      fixture.componentRef.setInput('titre', [{ texte: titre }]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.hero--longue') !== null).toBe(longue);
    });
  }

  function rendreLeTitre(titre: readonly MorceauDeTitre[]): {
    animations: number;
    lignes: string[];
    accents: (string | null)[];
  } {
    setup();
    fixture.componentRef.setInput('titre', titre);
    attachSoGetComputedStyleAppliesTheCascade(fixture);
    fixture.detectChanges();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1') as HTMLElement;
    const copie = h1.cloneNode(true) as HTMLElement;
    copie.querySelectorAll('br').forEach((saut) => saut.replaceWith('\n'));
    const rendu = {
      animations: h1.getAnimations({ subtree: true }).length,
      lignes: (copie.textContent ?? '')
        .split('\n')
        .map((ligne) => ligne.replace(/[ \t\n\r\f]+/g, ' ').trim()),
      accents: [...h1.querySelectorAll('.accent')].map((accent) => accent.textContent),
    };
    (fixture.nativeElement as HTMLElement).remove();
    return rendu;
  }

  it('VIT2-06 · le titre arrive immobile, passe à la ligne avant un morceau aLaLigne et garde l accent sur son morceau', () => {
    expect(
      rendreLeTitre([
        { texte: 'Des preuves,' },
        { texte: 'pas des ', aLaLigne: true },
        { texte: 'promesses', accent: true },
        { texte: '.' },
      ]),
    ).toEqual({
      animations: 0,
      lignes: ['Des preuves,', 'pas des promesses.'],
      accents: ['promesses'],
    });
  });

  it('VIT2-06 · un morceau fait d une espace sépare deux mots, l accent couvre son morceau entier', () => {
    expect(
      rendreLeTitre([{ texte: 'Manager' }, { texte: ' ' }, { texte: 'avant tout.', accent: true }]),
    ).toEqual({
      animations: 0,
      lignes: ['Manager avant tout.'],
      accents: ['avant tout.'],
    });
  });

  it('VIT2-06 · un premier morceau aLaLigne n ouvre pas le titre sur une ligne vide', () => {
    expect(rendreLeTitre([{ texte: 'Des idées', aLaLigne: true }]).lignes).toEqual(['Des idées']);
  });

  decrireRenduServeur(monter, (hote) => {
    expect(texteDe(hote.querySelector('h1'))).toBe('Titre');
  });

  describe('avec projection (page hote)', () => {
    @Component({
      standalone: true,
      imports: [AsiliHeroComponent],
      template: `
        <app-asili-hero [titre]="titre">
          <a cta class="btn btn-teal" href="/contact">Parler</a>
          <a cta class="btn btn-ghost" href="/projets">Voir</a>
        </app-asili-hero>
      `,
    })
    class HostComponent {
      protected readonly titre: readonly MorceauDeTitre[] = [
        { texte: 'Votre métier mérite ' },
        { texte: 'mieux', accent: true },
        { texte: '.' },
      ];
    }

    it('rend le titre et projette les CTA fournis par la page', () => {
      const host = rendreLHoteNavigateur(HostComponent);

      expect(host.querySelector('h1 .accent')?.textContent).toBe('mieux');
      expect(texteDe(host.querySelector('h1'))).toBe('Votre métier mérite mieux.');
      expect(
        [...host.querySelectorAll('.hero-cta a[cta]')].map((lien) => lien.getAttribute('href')),
      ).toEqual(['/contact', '/projets']);
    });

    it('applique le style scope au titre projete', () => {
      const hostFixture = TestBed.configureTestingModule({
        imports: [HostComponent],
        providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
      }).createComponent(HostComponent);
      attachSoGetComputedStyleAppliesTheCascade(hostFixture);
      hostFixture.detectChanges();
      const host = hostFixture.nativeElement as HTMLElement;

      expect(getComputedStyle(host.querySelector('h1 .accent') as HTMLElement).fontStyle).toBe(
        'italic',
      );

      hostFixture.destroy();
      host.remove();
    });
  });
});
