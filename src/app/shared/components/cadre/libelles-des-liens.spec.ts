import type { Type } from '@angular/core';
import { type OptionsDeMontage, pageMontee } from '../../../../testing/page/montage-page';
import { texteDe } from '../../../../testing/texte/textes-dom';
import { NotFoundComponent } from '../../../features/annexes/not-found/not-found.component';
import { HomeComponent } from '../../../features/home/home.component';
import { OfferComponent } from '../../../features/offer/offer.component';
import { PresentationComponent } from '../../../features/presentation/presentation.component';
import { RealisationComponent } from '../../../features/projets/fiche/realisation.component';
import { ProjetsComponent } from '../../../features/projets/projets.component';
import { nomCourt } from '../../../core/seo/noms-courts';
import { METADONNEES_DU_SITE, nomCourtServi } from '../../../core/seo/site-servi';

const LIBELLES: readonly (readonly [string, string, string, string])[] = [
  ['offer', '/offer', nomCourtServi('/offer'), 'Build a website'],
  ['projets', '/projets', nomCourtServi('/projets'), 'Work'],
  ['presentation', '/presentation', nomCourtServi('/presentation'), 'Tim'],
  ['growth-audit', '/growth-audit', nomCourtServi('/growth-audit'), 'Free diagnosis'],
];

const PAGES: readonly (readonly [string, Type<unknown>, OptionsDeMontage<unknown>?])[] = [
  ['l accueil', HomeComponent],
  ['Créer un site', OfferComponent],
  ['Travaux', ProjetsComponent],
  [
    'une fiche de projet',
    RealisationComponent,
    { avantRendu: (fixture) => fixture.componentRef.setInput('slug', 'atlanticbike') },
  ],
  ['Tim', PresentationComponent],
  ['la page introuvable', NotFoundComponent],
];

const enMinuscules = (texte: string): string => texte.toLocaleLowerCase('fr');

const liensVersLeMenu = (racine: HTMLElement): (readonly [string, string, string])[] =>
  Array.from(racine.querySelectorAll('a[href]')).flatMap((lien) => {
    const chemin = new URL(lien.getAttribute('href') ?? '', 'https://asilidesign.fr').pathname;
    const route = LIBELLES.find(([, cible]) => cible === chemin);
    return route ? [[chemin, texteDe(lien), route[2]] as const] : [];
  });

describe('REC-02 · un lien porte le mot de sa route, dans les pages comme dans le menu', () => {
  for (const [nom, composant, options] of PAGES) {
    describe(nom, () => {
      const page = pageMontee(composant, options);

      it(`REC-02 · ${nom} : chaque lien vers /offer, /projets, /presentation ou /growth-audit porte le libellé de sa route`, () => {
        const liens = liensVersLeMenu(page.racine);

        expect(liens.length).toBeGreaterThan(0);
        expect(
          liens
            .filter(
              ([, libelle, attendu]) => !enMinuscules(libelle).includes(enMinuscules(attendu)),
            )
            .map(([chemin, libelle]) => `${chemin} « ${libelle} »`),
        ).toEqual([]);
      });
    });
  }

  it('REC-02 · chaque page du menu porte son libellé, en français comme en anglais', () => {
    const noms = LIBELLES.map(([id]) => {
      const page = METADONNEES_DU_SITE.pages.find((entree) => entree.id === id);
      return page ? [nomCourt(page, 'fr'), nomCourt(page, 'en')] : [];
    });

    expect(noms).toEqual(LIBELLES.map(([, , fr, en]) => [fr, en]));
  });

  it('REC-02 · la page des travaux s ouvre sur ce mot dans Google', () => {
    const locales = METADONNEES_DU_SITE.pages.find(({ id }) => id === 'projets')?.locales;

    expect(locales?.['fr'].title).toBe('Travaux — Sites web, apps & outils sur mesure');
    expect(locales?.['en'].title).toMatch(/^Work /);
  });
});
