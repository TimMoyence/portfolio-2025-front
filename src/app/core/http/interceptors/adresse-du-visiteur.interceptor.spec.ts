import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { setupTestBed } from '../../../../testing/setup-test-bed';
import { ADRESSE_DU_VISITEUR } from '../../ssr/rendu-serveur';
import { adresseDuVisiteurInterceptor } from './adresse-du-visiteur.interceptor';

const API = 'https://api.interne:3000/api/v1/portfolio25';
const VISITEUR = '203.0.113.7';

function adresseTransmise(adresse: string | null, url: string): string | null {
  setupTestBed({
    http: false,
    appConfig: { apiBaseUrl: API },
    providers: [
      provideHttpClient(withInterceptors([adresseDuVisiteurInterceptor])),
      provideHttpClientTesting(),
      ...(adresse === null ? [] : [{ provide: ADRESSE_DU_VISITEUR, useValue: adresse }]),
    ],
  });
  TestBed.inject(HttpClient).get(url).subscribe();
  const requete = TestBed.inject(HttpTestingController).expectOne(url);
  const transmise = requete.request.headers.get('X-Forwarded-For');
  requete.flush({});
  return transmise;
}

describe('adresseDuVisiteurInterceptor', () => {
  it('transmet l adresse du visiteur a l API pendant le rendu serveur', () => {
    expect(adresseTransmise(VISITEUR, `${API}/articles`)).toBe(VISITEUR);
  });

  it('ne transmet pas l adresse du visiteur a un autre service que l API', () => {
    expect(adresseTransmise(VISITEUR, 'https://tiers.example/donnees')).toBeNull();
  });

  it('n ajoute rien dans le navigateur, ou aucune adresse n est fournie', () => {
    expect(adresseTransmise(null, `${API}/articles`)).toBeNull();
  });
});
