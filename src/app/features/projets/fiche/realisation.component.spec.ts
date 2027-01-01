import { METADONNEES_DU_SITE } from '../../../core/seo/site-servi';
import { texteDe as texte } from '../../../../testing/texte/textes-dom';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { buildRealisation as realisationDe } from '../../../../testing/factories/realisation.factory';
import { setupTestBed } from '../../../../testing/setup-test-bed';
import { routes } from '../../../app.routes';
import { NOM_DU_SITE } from '../../../core/seo/pages/nom-du-site';
import { nomCourt } from '../../../core/seo/noms-courts';
import { NotFoundComponent } from '../../annexes/not-found/not-found.component';
import { projetDeLaListe, REALISATIONS } from '../realisations.data';
import { SLUGS_DES_REALISATIONS } from '../../../../testing/fixtures/slugs-des-realisations';
import { RealisationComponent } from './realisation.component';

const pages = METADONNEES_DU_SITE.pages;

async function ouvrir(url: string): Promise<{ harnais: RouterTestingHarness; page: HTMLElement }> {
  setupTestBed({
    http: false,
    providers: [provideRouter(routes, withComponentInputBinding())],
  });
  const harnais = await RouterTestingHarness.create();
  await harnais.navigateByUrl(url);
  harnais.detectChanges();
  return { harnais, page: harnais.routeNativeElement as HTMLElement };
}

describe('REC-11 · une réalisation se raconte sur sa propre page', () => {
  describe('les routes', () => {
    it('REC-11 · une route par slug, en minuscules, dans l ordre de la liste', () => {
      const chemins = routes
        .map(({ path }) => path ?? '')
        .filter((chemin) => chemin.startsWith('projets/'));

      expect(REALISATIONS.map(({ slug }) => slug)).toEqual(SLUGS_DES_REALISATIONS);
      expect(chemins).toEqual(SLUGS_DES_REALISATIONS.map((slug) => `projets/${slug}`));
    });

    it('REC-11 · chaque fiche a son titre « <nom court dans la langue> — Asili Design » et la description de sa carte, en fr et en en', () => {
      for (const realisation of REALISATIONS) {
        const entree = pages.find(({ id }) => id === `projet-${realisation.slug}`);

        expect(entree?.path).withContext(realisation.slug).toBe(`/projets/${realisation.slug}`);
        expect(entree?.index).withContext(realisation.slug).toBeTrue();
        for (const langue of ['fr', 'en']) {
          expect(entree?.locales[langue]?.title)
            .withContext(`${realisation.slug} (${langue})`)
            .toBe(entree && `${nomCourt(entree, langue)} — ${NOM_DU_SITE}`);
        }
        expect(realisation.titre)
          .withContext(realisation.slug)
          .toBe(entree ? nomCourt(entree, 'fr') : '');
        expect(entree?.locales['en']?.description.length)
          .withContext(realisation.slug)
          .toBeGreaterThan(0);
        expect(projetDeLaListe(realisation).description)
          .withContext(realisation.slug)
          .toBe(entree?.locales['fr']?.description ?? '');
      }
    });
  });

  describe('la fiche', () => {
    for (const [slug, besoin] of [
      ['musaium', 'app-mobile'],
      ['gestion-de-chais', 'sur-mesure'],
      ['maria-naumenko', 'creer'],
      ['slide-shot', 'sur-mesure'],
    ] as const) {
      it(`REC-11 · /projets/${slug} suit défi, construit, résultat puis mène au contact avec le besoin ${besoin}`, async () => {
        const { harnais, page } = await ouvrir(`/projets/${slug}`);
        const realisation = realisationDe(slug);
        const parties = [...page.querySelectorAll('.recit section')].map((partie) => [
          texte(partie.querySelector('h2')),
          texte(partie.querySelector('p')),
        ]);
        const appel = page.querySelector('.suite-du-recit a');

        expect(harnais.routeDebugElement?.componentInstance).toBeInstanceOf(RealisationComponent);
        expect(texte(page.querySelector('h1'))).toBe(realisation.titre);
        expect(parties).toEqual([
          ['Le défi', realisation.recit.defi],
          ['Ce que j’ai construit', realisation.recit.construit],
          ['Aujourd’hui', realisation.recit.resultat],
        ]);
        expect(texte(appel)).toBe('Un projet comparable\u00a0? Parlons de votre site');
        expect(appel?.getAttribute('href')).toBe(`/contact?besoin=${besoin}`);
      });
    }

    for (const [slug, depot] of [
      ['slide-shot', 'https://github.com/TimMoyence/slide-shot'],
      ['outillage-claude', 'https://github.com/TimMoyence/outillage-claude'],
      ['schema-atlas', null],
      ['atlanticbike', null],
    ] as const) {
      it(`VIT2-08 · /projets/${slug} ${depot ? 'montre son code dans un nouvel onglet' : 'ne montre aucun code'}`, async () => {
        const { page } = await ouvrir(`/projets/${slug}`);
        const lien = page.querySelector('.suite-du-recit a[target="_blank"]');

        expect(
          lien && [
            texte(lien),
            lien.getAttribute('href'),
            lien.getAttribute('target'),
            lien.getAttribute('rel'),
          ],
        ).toEqual(depot && ['Voir le code', depot, '_blank', 'noopener noreferrer']);
      });
    }

    for (const url of ['/projets/inconnu', '/projets/AtlanticBike', '/projets/atlanticbike/plus']) {
      it(`REC-11 · ${url} tombe sur la page introuvable`, async () => {
        const { harnais } = await ouvrir(url);

        expect(harnais.routeDebugElement?.componentInstance).toBeInstanceOf(NotFoundComponent);
      });
    }
  });
});
