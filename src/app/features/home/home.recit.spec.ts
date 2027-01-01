import { texteDe as texte } from '../../../testing/texte/textes-dom';
import { LOCALE_ID, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { faqRendue } from '../../../testing/page/faq-rendue';
import { cliquerSansQuitterLaPage, pageMontee } from '../../../testing/page/montage-page';
import { variantesDeLargeur } from '../../shared/images/variantes-de-largeur';
import { NomDuVisiteur } from '../../shared/offre/nom-du-visiteur';
import { faqDuSite } from '../../shared/offre/prix-et-delai';
import { PresentationComponent } from '../presentation/presentation.component';
import { HomeComponent } from './home.component';

describe('l accueil', () => {
  const page = pageMontee(HomeComponent);

  it('a un seul h1 : le reflet exact de votre métier', () => {
    expect([...page.racine.querySelectorAll('h1')].map(texte)).toEqual([
      'Le reflet exact de votre métier.',
    ]);
  });

  it('REC-05 · l ouverture et le nom sur l eau mènent au contact avec le besoin « creer »', () => {
    for (const chapitre of ['ouverture', 'nom']) {
      expect(
        page.racine.querySelector(`[data-chapitre="${chapitre}"] a.lien`)?.getAttribute('href'),
      )
        .withContext(chapitre)
        .toBe('/contact?besoin=creer');
    }
  });

  it('REC-06 · le problème : un site muet, introuvable, qui ne fait pas appeler', () => {
    expect([...page.racine.querySelectorAll('.probleme li')].map(texte)).toEqual([
      'Il ne dit pas ce que vous faites.',
      'On ne le trouve pas.',
      'Il ne fait pas appeler.',
    ]);
  });

  it('REC-06 · Tim : manager chez Decathlon, développeur et formateur, sans jargon', () => {
    const tim = texte(page.racine.querySelector('[aria-labelledby="tim-titre"]'));

    expect(tim).toContain('Six ans manager chez Decathlon');
    expect(tim).toContain('puis développeur et formateur');
    expect(tim).toContain('sans jargon');
  });

  it('REC-06 · la FAQ des objections lit la liste unique du prix, du délai et de l après', () => {
    const attendues = faqDuSite(TestBed.inject(LOCALE_ID));
    const questions = faqRendue(page.racine, attendues.length).querySelectorAll('details');

    expect(
      [...questions].map((item) => [
        texte(item.querySelector('summary')),
        texte(item.querySelector('p')),
      ]),
    ).toEqual(attendues.map(({ question, reponse }) => [question, reponse]));
  });

  it('un nom écrit sur l eau suit le visiteur jusqu au contact', () => {
    const champ = page.racine.querySelector('#nom-sur-l-eau') as HTMLInputElement;
    champ.value = 'Atelier Lune';
    cliquerSansQuitterLaPage(
      page.racine.querySelector('[data-chapitre="nom"] a.lien') as HTMLElement,
    );

    expect(TestBed.inject(NomDuVisiteur).reprendre()).toEqual({
      firstName: 'Atelier',
      lastName: 'Lune',
    });
  });
});

describe('VIT2-10 · l accueil montre le portrait de la page Tim, servi à sa largeur', () => {
  const portraitDe = (image: Element | null) =>
    ['src', 'srcset', 'width', 'height', 'alt'].map((attribut) => image?.getAttribute(attribut));
  const PORTRAIT = [
    '/assets/images/portrait/1000.webp',
    variantesDeLargeur('/assets/images/portrait', 1000),
    '1000',
    '1145',
    'Tim Moyence, fondateur d’Asili Design',
  ];
  const pages: readonly {
    titre: string;
    composant: Type<unknown>;
    selecteur: string;
    chargement: readonly [string, string];
  }[] = [
    {
      titre: 'VIT2-10 · l accueil le charge à l approche',
      composant: HomeComponent,
      selecteur: 'app-portrait img',
      chargement: ['loading', 'lazy'],
    },
    {
      titre: 'VIT2-10 · la page Tim le montre en priorité',
      composant: PresentationComponent,
      selecteur: 'app-portrait img',
      chargement: ['fetchpriority', 'high'],
    },
  ];
  for (const { titre, composant, selecteur, chargement } of pages) {
    describe(titre, () => {
      const page = pageMontee(composant);

      it(titre, () => {
        const image = page.racine.querySelector(selecteur);

        expect(portraitDe(image)).toEqual(PORTRAIT);
        expect(image?.getAttribute(chargement[0])).toBe(chargement[1]);
      });
    });
  }
});
