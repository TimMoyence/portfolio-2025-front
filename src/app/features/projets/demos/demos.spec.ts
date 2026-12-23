import { LOCALE_ID, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { texteDe } from '../../../../testing/texte/textes-dom';
import { AtlanticbikeDemoComponent } from './atlanticbike-demo.component';
import { ChampDeDemoComponent } from './cadre/champ-de-demo.component';
import { DemoComponent } from './cadre/demo.component';
import { ChaisDemoComponent } from './chais-demo.component';
import { MariaDemoComponent } from './maria-demo.component';
import { MusaiumDemoComponent } from './musaium/musaium-demo.component';
import { OEUVRES } from './musaium/oeuvres';
import { ZenfirstDemoComponent } from './zenfirst-demo.component';

function monter(composant: Type<unknown>) {
  const fixture = TestBed.createComponent(composant);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const champs = [...page.querySelectorAll('input')];
  return {
    champs,
    page,
    figure: (selecteur: string) => page.querySelectorAll(selecteur).length,
    resultat: () => texteDe(page.querySelector('[role="status"]')).replace(/\s/g, ' '),
    saisir: (rang: number, valeur: string) => {
      champs[rang].value = valeur;
      champs[rang].dispatchEvent(new Event('input'));
      fixture.detectChanges();
    },
    cliquer: (selecteur: string) => {
      page.querySelector<HTMLElement>(selecteur)?.click();
      fixture.detectChanges();
    },
  };
}

describe('les cinq démonstrations', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] }),
  );

  it('RCT-6 · le cadre annonce les données fictives et porte le titre de la section', () => {
    const fixture = TestBed.createComponent(DemoComponent);
    fixture.componentRef.setInput('titre', 'Essai');
    fixture.componentRef.setInput('consigne', 'Consigne');
    fixture.componentRef.setInput('refus', 'Refus');
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(texteDe(page.querySelector('.demo-mention'))).toBe('Démonstration, données fictives');
    expect(texteDe(page.querySelector('#demo-titre'))).toBe('Essai');
    expect(texteDe(page.querySelector('[role="status"]'))).toBe('Refus');
  });

  it('un champ refusé renvoie au message, un champ accepté non', () => {
    const fixture = TestBed.createComponent(ChampDeDemoComponent);
    fixture.componentRef.setInput('libelle', 'Volume');
    fixture.componentRef.setInput('valeur', '12');
    fixture.detectChanges();
    const champ = (fixture.nativeElement as HTMLElement).querySelector('input');

    expect(champ?.getAttribute('aria-describedby')).toBeNull();
    fixture.componentRef.setInput('refuse', true);
    fixture.detectChanges();
    expect(champ?.getAttribute('aria-describedby')).toBe('demo-resultat');
    expect(champ?.getAttribute('aria-invalid')).toBe('true');
  });

  it('RCT-2 · chais : seul le lot en cause est marqué', () => {
    const { champs, resultat, saisir } = monter(ChaisDemoComponent);

    expect(resultat()).toContain('200 L');
    saisir(1, '250');
    expect(resultat()).toContain('Le lot B');
    expect(champs.map((champ) => champ.getAttribute('aria-invalid'))).toEqual([null, 'true']);
  });

  it('RCT-4 · vélos : la grille allume un point par vélo et par jour', () => {
    const { figure, saisir } = monter(AtlanticbikeDemoComponent);

    expect(figure('circle.loue')).toBe(6);
    saisir(0, '3');
    expect(figure('circle.loue')).toBe(9);
    saisir(0, '11');
    expect(figure('circle.loue')).toBe(0);
  });

  it('RCT-5 · rentabilité : seule l hypothèse en cause est marquée', () => {
    const { champs, resultat, saisir } = monter(ZenfirstDemoComponent);

    expect(resultat()).toContain('6 000 €');
    saisir(1, '0');
    expect(resultat()).toContain('1 €');
    expect(champs.map((champ) => champ.getAttribute('aria-invalid'))).toEqual([null, 'true', null]);
  });

  it('RCT-3 · Maria : la constellation ne se relie qu à la troisième réponse', () => {
    const { cliquer, figure, resultat } = monter(MariaDemoComponent);
    cliquer('fieldset:nth-of-type(1) input');
    cliquer('fieldset:nth-of-type(2) input');

    expect(figure('circle.allumee')).toBe(2);
    expect(figure('svg path')).toBe(0);
    cliquer('fieldset:nth-of-type(3) input');
    expect(figure('svg path')).toBe(1);
    expect(resultat()).toContain('Conception de formations');
  });

  it('RCT-1 · Musaium : l œuvre choisie change le dessin et le texte', () => {
    const { cliquer, figure, resultat } = monter(MusaiumDemoComponent);

    expect(resultat()).toBe(OEUVRES.venus.explications.fr);
    cliquer('.demo-option[aria-pressed="false"]');
    expect(resultat()).toBe(OEUVRES.victoire.explications.fr);
    expect(figure('svg path')).toBe(OEUVRES.victoire.dessin.traits.length);
  });
});
