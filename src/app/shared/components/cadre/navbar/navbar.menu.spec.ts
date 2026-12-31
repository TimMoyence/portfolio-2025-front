import { TestBed } from '@angular/core/testing';
import { navbarMontee } from '../../../../../testing/page/navbar-montee';
import { texteDe as texte } from '../../../../../testing/texte/textes-dom';
import { jsonLdDeLaPage } from '../../../../core/seo/json-ld';
import { METADONNEES_DU_SITE } from '../../../../core/seo/site-servi';
import { FooterComponent } from '../footer/footer.component';

const MENU = ['Travaux', 'Créer un site', 'Apprendre', 'Journal', 'Tim', 'Contact'];

const liens = (zone: Element): [string, string][] =>
  [...zone.querySelectorAll('a[href]')].map((lien) => [
    lien.getAttribute('href') ?? '',
    texte(lien),
  ]);

describe('REC-02 · le menu tient en six liens, et chaque route porte un seul libellé', () => {
  const navbar = navbarMontee();

  const menu = (): Element => navbar.racine.querySelector('[data-menu]') as Element;

  it('REC-02 · les six pages, travaux d abord et contact en dernier', () => {
    expect(liens(menu()).map(([, libelle]) => libelle)).toEqual(MENU);
  });

  it('REC-02 · tout ce qui navigue est un lien, connexion comprise ; seule l ouverture est un bouton', () => {
    expect([...navbar.racine.querySelectorAll('button')].map(texte)).toEqual(['Menu']);
    expect(texte(navbar.racine.querySelector('a[href="/login"]'))).toBe('Connexion');
  });

  it('REC-02 · le diagnostic reste hors du menu', () => {
    expect(liens(menu()).map(([adresse]) => adresse)).not.toContain('/growth-audit');
  });

  it('REC-02 · menu, pied et navigation du référencement donnent un seul libellé par route', () => {
    const pied = TestBed.createComponent(FooterComponent);
    pied.detectChanges();
    const navigation = jsonLdDeLaPage(METADONNEES_DU_SITE, 'fr').find(
      (bloc) => bloc['@type'] === 'SiteNavigationElement',
    );
    const noms = (navigation?.['name'] ?? []) as readonly string[];
    const referencement = ((navigation?.['url'] ?? []) as readonly string[]).map(
      (url, rang): [string, string] => [new URL(url).pathname.replace(/^\/fr/, ''), noms[rang]],
    );
    const libelles = new Map<string, Set<string>>();
    for (const [adresse, libelle] of [
      ...liens(menu()),
      ...[
        ...(pied.nativeElement as HTMLElement).querySelectorAll('nav, .asili-footer__legal'),
      ].flatMap(liens),
      ...referencement,
    ]) {
      libelles.set(adresse, (libelles.get(adresse) ?? new Set()).add(libelle));
    }
    const lu = (adresse: string): string[] => [...(libelles.get(adresse) ?? [])];

    expect(lu('/offer')).toEqual(['Créer un site']);
    expect(lu('/projets')).toEqual(['Travaux']);
    expect(lu('/presentation')).toEqual(['Tim']);
    expect(lu('/growth-audit')).toEqual(['Diagnostic gratuit']);
    expect([...libelles].filter(([, noms]) => noms.size > 1).map(([adresse]) => adresse)).toEqual(
      [],
    );
  });
});
