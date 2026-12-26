import { of, throwError } from 'rxjs';
import type { AtelierPort } from '../../../../core/ports/atelier.port';
import {
  AVIS_RENDU,
  createAtelierPortStub,
} from '../../../../../testing/factories/formations/atelier.factory';
import { refusDuBack } from '../../../../../testing/factories/serveur/probleme-http.factory';
import { annonces } from '../../../../../testing/dom/annonces';
import {
  type AtelierMonte,
  monterAvecLePort,
  REPONSE_VALIDE,
} from '../../../../../testing/formations/atelier-monte';

const TROP_D_ENVOIS =
  'Trop d’envois depuis votre connexion. Réessayez dans une minute, ou comparez avec le corrigé.';
const INDISPONIBLE = 'La correction est indisponible pour le moment. Comparez avec le corrigé.';

const ECHECS: readonly (readonly [string, (port: jasmine.SpyObj<AtelierPort>) => void, string])[] =
  [
    ...[0, 400, 404, 500, 503].map(
      (statut) =>
        [
          statut === 0 ? 'réseau coupé' : `réponse ${statut}`,
          (port: jasmine.SpyObj<AtelierPort>) =>
            port.corriger.and.returnValue(throwError(() => refusDuBack(statut))),
          INDISPONIBLE,
        ] as const,
    ),
    [
      'trop d’envois',
      (port) => port.corriger.and.returnValue(throwError(() => refusDuBack(429))),
      TROP_D_ENVOIS,
    ],
    [
      'correction indisponible',
      (port) => port.corriger.and.returnValue(of({ statut: 'indisponible' })),
      INDISPONIBLE,
    ],
    [
      'réponse illisible',
      (port) => port.corriger.and.returnValue(throwError(() => new Error('illisible'))),
      INDISPONIBLE,
    ],
    [
      'épreuve refusée par la limite',
      (port) => port.epreuve.and.returnValue(throwError(() => refusDuBack(429))),
      TROP_D_ENVOIS,
    ],
    [
      'épreuve injoignable',
      (port) => port.epreuve.and.returnValue(throwError(() => refusDuBack(0))),
      INDISPONIBLE,
    ],
  ];

async function envoyerJusquALAnnonce(atelier: AtelierMonte): Promise<void> {
  atelier.ecrire(REPONSE_VALIDE);
  atelier.envoyer();
  await atelier.jusqua(() => annonces(atelier.racine, 'alert').some((texte) => texte !== ''));
}

async function atelierRenvoyeAuCorrige(port: AtelierPort, message: string): Promise<AtelierMonte> {
  const atelier = monterAvecLePort(port);
  await envoyerJusquALAnnonce(atelier);
  expect(annonces(atelier.racine, 'alert')).toEqual([message]);
  expect(atelier.corrige()?.open).toBeTrue();
  return atelier;
}

function portQuiRefusePuisCorrige(statut: number): jasmine.SpyObj<AtelierPort> {
  const port = createAtelierPortStub();
  port.corriger.and.returnValues(
    throwError(() => refusDuBack(statut)),
    of(AVIS_RENDU),
  );
  return port;
}

async function obtenirUnAvisSansMessage(atelier: AtelierMonte): Promise<void> {
  await atelier.envoyerJusquALAvis();
  expect(atelier.texte()).toContain('Réussi');
  expect(annonces(atelier.racine, 'alert').join('')).toBe('');
}

describe('GAB-4 · la correction impossible', () => {
  for (const [cas, preparer, message] of ECHECS) {
    it(`${cas} → « ${message} », texte gardé, corrigé ouvert, nouvel envoi possible`, async () => {
      const port = createAtelierPortStub();
      preparer(port);

      const atelier = await atelierRenvoyeAuCorrige(port, message);

      expect(atelier.champ()?.value).toBe(REPONSE_VALIDE);
      expect(atelier.bouton()?.disabled).toBeFalse();
    });
  }

  it('un 403 fait résoudre une nouvelle épreuve et renvoie une fois, sans geste ni message', async () => {
    const port = portQuiRefusePuisCorrige(403);
    const atelier = monterAvecLePort(port);

    atelier.ecrire(REPONSE_VALIDE);
    await obtenirUnAvisSansMessage(atelier);

    expect(port.epreuve).toHaveBeenCalledTimes(2);
    expect(port.corriger).toHaveBeenCalledTimes(2);
  });

  it('deux 403 de suite → message d’indisponibilité, jamais un troisième envoi', async () => {
    const port = createAtelierPortStub();
    port.corriger.and.returnValue(throwError(() => refusDuBack(403)));

    await atelierRenvoyeAuCorrige(port, INDISPONIBLE);

    expect(port.corriger).toHaveBeenCalledTimes(2);
  });

  for (const statut of [429, 0]) {
    it(`épreuve refusée (${statut}) pendant l’écriture → aucun message, aucune relance par frappe, nouvelle demande au clic`, async () => {
      const port = createAtelierPortStub();
      port.epreuve.and.returnValues(
        throwError(() => refusDuBack(statut)),
        of({ jeton: 'second-jeton', difficulte: 1 }),
      );
      const atelier = monterAvecLePort(port);

      atelier.ecrire('Garde');
      await atelier.jusqua(() => port.epreuve.calls.count() > 0);
      atelier.ecrire('Garde un message');
      atelier.ecrire(REPONSE_VALIDE);
      expect(port.epreuve).toHaveBeenCalledTimes(1);
      expect(annonces(atelier.racine, 'alert').join('')).toBe('');

      await obtenirUnAvisSansMessage(atelier);

      expect(port.epreuve).toHaveBeenCalledTimes(2);
      expect(port.corriger).toHaveBeenCalledOnceWith(
        'automatiser-avec-ia',
        jasmine.objectContaining({ epreuve: 'second-jeton' }),
      );
    });
  }

  it('le corrigé s’ouvre avant tout envoi et montre la réponse rédigée', () => {
    const atelier = monterAvecLePort(createAtelierPortStub());

    expect(atelier.corrige()?.open).toBeFalse();
    expect(atelier.corrige()?.textContent).toContain(
      'Garde un message seulement s’il porte un lien vers l’article et une date de moins de 48 heures.',
    );
  });

  it('corrigé, puis en panne, puis corrigé → la panne s’annonce seule, la correction neuve s’annonce', async () => {
    const port = createAtelierPortStub();
    port.corriger.and.returnValues(
      of(AVIS_RENDU),
      throwError(() => refusDuBack(503)),
      of(AVIS_RENDU),
    );
    const atelier = monterAvecLePort(port);
    atelier.ecrire(REPONSE_VALIDE);
    await obtenirUnAvisSansMessage(atelier);
    expect(annonces(atelier.racine, 'status').join('')).toContain('Réussi');

    await envoyerJusquALAnnonce(atelier);

    expect(atelier.texte()).toContain('Réussi');
    expect(annonces(atelier.racine, 'alert')).toEqual([INDISPONIBLE]);
    expect(annonces(atelier.racine, 'status').join('')).not.toContain('Réussi');

    atelier.envoyer();
    await atelier.jusqua(() => annonces(atelier.racine, 'status').join('').includes('Réussi'));

    expect(annonces(atelier.racine, 'status').join('')).toContain('Réussi');
    expect(annonces(atelier.racine, 'alert').join('')).toBe('');
  });

  it('un avis reçu après une panne efface le message', async () => {
    const atelier = monterAvecLePort(portQuiRefusePuisCorrige(503));
    await envoyerJusquALAnnonce(atelier);

    await obtenirUnAvisSansMessage(atelier);
  });
});
