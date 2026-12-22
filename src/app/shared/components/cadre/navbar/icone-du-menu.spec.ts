import { PLATFORM_ID } from '@angular/core';
import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { navbarMontee } from '../../../../../testing/page/navbar-montee';

describe('FIN-3 · l’icône du menu est dans le HTML servi', () => {
  const navbar = navbarMontee({ provide: PLATFORM_ID, useValue: 'server' });

  it('rendu serveur de la barre → .asili-burger contient un svg dessiné, sans requête HTTP', () => {
    const dessin = navbar.racine.querySelector('.asili-burger svg path');

    expect(dessin?.getAttribute('d')).toBeTruthy();
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });
});
