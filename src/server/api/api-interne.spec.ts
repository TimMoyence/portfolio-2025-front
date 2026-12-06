import { HTTP_TRANSFER_CACHE_ORIGIN_MAP } from '@angular/common/http';
import { Injector } from '@angular/core';
import { APP_CONFIG } from '../../app/core/config/app-config.token';
import { configurationDeLApplication } from '../../app/core/config/configuration-de-l-application';
import { ADRESSE_DU_VISITEUR } from '../../app/core/ssr/rendu-serveur';
import { buildAppConfig } from '../../testing/factories/app-config.factory';
import { fournisseursDuRendu } from './api-interne';

const ENVIRONNEMENT = buildAppConfig({
  apiBaseUrl: 'https://asilidesign.fr/api/v1/portfolio25',
});
const INTERNE = 'https://api.interne:3000/api/v1/portfolio25';

function application(apiInterne: string | null, adresse: string | undefined): Injector {
  const plateforme = Injector.create({
    providers: fournisseursDuRendu(ENVIRONNEMENT, apiInterne)(adresse),
  });
  return Injector.create({
    providers: [configurationDeLApplication(ENVIRONNEMENT)],
    parent: plateforme,
  });
}

describe('fournisseursDuRendu', () => {
  it('fait appeler l API par le reseau interne pendant le rendu, malgre la configuration de l application', () => {
    const rendu = application(INTERNE, '203.0.113.7');

    expect(rendu.get(APP_CONFIG)).toEqual({ ...ENVIRONNEMENT, apiBaseUrl: INTERNE });
    expect(rendu.get(ADRESSE_DU_VISITEUR)).toBe('203.0.113.7');
  });

  it('range les reponses du rendu sous l origine publique, que le navigateur relit sans rappeler l API', () => {
    expect(application(INTERNE, '203.0.113.7').get(HTTP_TRANSFER_CACHE_ORIGIN_MAP)).toEqual({
      'https://api.interne:3000': 'https://asilidesign.fr',
    });
  });

  it('garde l API publique et ne transmet aucune adresse sans URL interne', () => {
    const rendu = application(null, '203.0.113.7');

    expect(rendu.get(APP_CONFIG)).toEqual(ENVIRONNEMENT);
    expect(rendu.get(ADRESSE_DU_VISITEUR, null)).toBeNull();
  });

  it('ne pretend aucune adresse quand le serveur ne connait pas le visiteur', () => {
    expect(application(INTERNE, undefined).get(ADRESSE_DU_VISITEUR, null)).toBeNull();
  });
});
