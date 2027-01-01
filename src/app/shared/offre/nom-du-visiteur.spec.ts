import { TestBed } from '@angular/core/testing';
import { NomDuVisiteur, separerLeNom } from './nom-du-visiteur';

describe('ACC-3 · le nom écrit sur l’eau', () => {
  it('ACC-3 · le premier mot est le prénom, le reste le nom, sans espace en trop', () => {
    expect(separerLeNom('  Marie-Charlotte  de la   Tour ')).toEqual({
      firstName: 'Marie-Charlotte',
      lastName: 'de la Tour',
    });
    expect(separerLeNom('Camille')).toEqual({ firstName: 'Camille', lastName: '' });
    expect(separerLeNom('   ')).toEqual({ firstName: '', lastName: '' });
  });

  it('ACC-3 · il ne se reprend qu’une fois', () => {
    const visiteur = TestBed.inject(NomDuVisiteur);
    visiteur.garder('Camille Durand');

    expect(visiteur.reprendre()).toEqual({ firstName: 'Camille', lastName: 'Durand' });
    expect(visiteur.reprendre()).toEqual({ firstName: '', lastName: '' });
  });
});
