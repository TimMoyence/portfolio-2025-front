import type express from 'express';
import { PERMANENT_REDIRECTS, redirigerLesPagesRetirees, resolveRedirect } from './redirects';

interface RedirectCall {
  status: number;
  location: string;
}

const stubResponse = (): { res: express.Response; calls: RedirectCall[] } => {
  const calls: RedirectCall[] = [];
  const res = {
    redirect: (status: number, location: string): void => {
      calls.push({ status, location });
    },
  } as unknown as express.Response;
  return { res, calls };
};

const demander = (path: string): { calls: RedirectCall[]; nextCalled: boolean } => {
  const { res, calls } = stubResponse();
  let nextCalled = false;
  redirigerLesPagesRetirees({ path } as express.Request, res, () => {
    nextCalled = true;
  });
  return { calls, nextCalled };
};

describe('redirects', () => {
  describe('resolveRedirect', () => {
    it("redirige l'ancienne etude de cas vers /projets, locale preservee", () => {
      expect(resolveRedirect('/client-project')).toBe('/fr/projets');
      expect(resolveRedirect('/fr/client-project')).toBe('/fr/projets');
      expect(resolveRedirect('/en/client-project')).toBe('/en/projets');
    });

    it('redirige /home vers la racine localisee canonique, slash final compris', () => {
      expect(resolveRedirect('/home')).toBe('/fr/');
      expect(resolveRedirect('/fr/home')).toBe('/fr/');
      expect(resolveRedirect('/en/home')).toBe('/en/');
    });

    it("redirige l'atelier retire et chacune de ses sous-pages vers /projets, locale preservee", () => {
      expect(resolveRedirect('/atelier')).toBe('/fr/projets');
      expect(resolveRedirect('/atelier/meteo/app')).toBe('/fr/projets');
      expect(resolveRedirect('/fr/atelier')).toBe('/fr/projets');
      expect(resolveRedirect('/fr/atelier/sebastian/app/badges')).toBe('/fr/projets');
      expect(resolveRedirect('/en/atelier')).toBe('/en/projets');
      expect(resolveRedirect('/en/Atelier/meteo/')).toBe('/en/projets');
    });

    it('VID-2 · redirige la fiche du site lui-même vers /projets, locale préservée', () => {
      expect(resolveRedirect('/projets/asilidesign')).toBe('/fr/projets');
      expect(resolveRedirect('/fr/projets/asilidesign/')).toBe('/fr/projets');
      expect(resolveRedirect('/en/projets/asilidesign')).toBe('/en/projets');
    });

    it('redirige le module budget retire vers la racine localisee', () => {
      expect(resolveRedirect('/commonbudgetTM')).toBe('/fr/');
      expect(resolveRedirect('/fr/commonbudgetTM')).toBe('/fr/');
      expect(resolveRedirect('/en/commonbudgetTM')).toBe('/en/');
    });

    it('redirige l ancienne demonstration de cours vers le catalogue des formations, locale preservee', () => {
      expect(resolveRedirect('/cours/demo')).toBe('/fr/formations');
      expect(resolveRedirect('/fr/cours/demo')).toBe('/fr/formations');
      expect(resolveRedirect('/en/cours/demo/')).toBe('/en/formations');
    });

    it('redirige l ancien slug du cours B2-02 vers le cours v3, locale preservee', () => {
      expect(resolveRedirect('/formations/b2-02-serie-statistique-une-variable')).toBe(
        '/fr/formations/b2-02-series-statistiques',
      );
      expect(resolveRedirect('/fr/formations/b2-02-serie-statistique-une-variable')).toBe(
        '/fr/formations/b2-02-series-statistiques',
      );
      expect(resolveRedirect('/en/formations/b2-02-serie-statistique-une-variable/')).toBe(
        '/en/formations/b2-02-series-statistiques',
      );
    });

    for (const formation of ['automatiser-avec-ia', 'audit-seo-diy']) {
      it(`redirige la boîte à outils retirée de ${formation} vers sa formation, locale préservée`, () => {
        expect(resolveRedirect(`/formations/${formation}/toolkit`)).toBe(
          `/fr/formations/${formation}`,
        );
        expect(resolveRedirect(`/fr/formations/${formation}/toolkit`)).toBe(
          `/fr/formations/${formation}`,
        );
        expect(resolveRedirect(`/en/formations/${formation}/toolkit/`)).toBe(
          `/en/formations/${formation}`,
        );
      });
    }

    it('VIT2-07 · redirige la fiche InnovMind vers Musaium, locale préservée, sans sous-page', () => {
      expect(resolveRedirect('/projets/innovmind')).toBe('/fr/projets/musaium');
      expect(resolveRedirect('/fr/projets/innovmind')).toBe('/fr/projets/musaium');
      expect(resolveRedirect('/EN/Projets/InnovMind/')).toBe('/en/projets/musaium');
      expect(resolveRedirect('/fr/projets/innovmind/plus')).toBeNull();
    });

    it('redirige ia-solopreneurs et sa boîte à outils, jeton compris, vers « Automatiser »', () => {
      expect(resolveRedirect('/fr/formations/ia-solopreneurs/toolkit')).toBe(
        '/fr/formations/automatiser-avec-ia',
      );
      expect(resolveRedirect('/en/formations/ia-solopreneurs/toolkit/jeton')).toBe(
        '/en/formations/automatiser-avec-ia',
      );
      expect(resolveRedirect('/fr/formations/ia-solopreneurs-bis')).toBeNull();
    });

    it('CAT-5 · reconnaît l ancienne adresse écrite en majuscules encodées, en une seule redirection', () => {
      expect(resolveRedirect('/fr/formations/%49A-solopreneurs')).toBe(
        '/fr/formations/automatiser-avec-ia',
      );
      expect(resolveRedirect('/en/formations/%49%41-Solopreneurs/toolkit')).toBe(
        '/en/formations/automatiser-avec-ia',
      );
    });

    it('ne prend pas pour l atelier un chemin qui en partage seulement le debut', () => {
      expect(resolveRedirect('/ateliers')).toBeNull();
      expect(resolveRedirect('/fr/atelier-ia')).toBeNull();
    });

    it('ne redirige pas un chemin hors table', () => {
      expect(resolveRedirect('/projets')).toBeNull();
      expect(resolveRedirect('/fr/projets')).toBeNull();
      expect(resolveRedirect('/')).toBeNull();
      expect(resolveRedirect('/fr/contact')).toBeNull();
      expect(resolveRedirect('/client-project-bis')).toBeNull();
      expect(resolveRedirect('/fr/client-project/detail')).toBeNull();
    });

    it('reproduit le matching Express : insensible a la casse et au slash final', () => {
      expect(resolveRedirect('/CLIENT-PROJECT')).toBe('/fr/projets');
      expect(resolveRedirect('/FR/Client-Project')).toBe('/fr/projets');
      expect(resolveRedirect('/home/')).toBe('/fr/');
      expect(resolveRedirect('/en/home/')).toBe('/en/');
    });
  });

  describe('redirigerLesPagesRetirees', () => {
    it('emet un vrai 301 vers la cible attendue pour chaque source', () => {
      for (const [source, target] of Object.entries(PERMANENT_REDIRECTS)) {
        const { calls, nextCalled } = demander(source);

        expect(calls)
          .withContext(`${source} devrait rediriger en 301 vers ${target}`)
          .toEqual([{ status: 301, location: target }]);
        expect(nextCalled).withContext(`${source} ne devrait pas poursuivre la chaine`).toBeFalse();
      }
    });

    it('verrouille le comportement observable mesure en production', () => {
      expect(demander('/client-project').calls).toEqual([{ status: 301, location: '/fr/projets' }]);
      expect(demander('/fr/client-project').calls).toEqual([
        { status: 301, location: '/fr/projets' },
      ]);
      expect(demander('/en/client-project').calls).toEqual([
        { status: 301, location: '/en/projets' },
      ]);
    });

    it("emet un 301 pour les sous-pages de l'atelier", () => {
      expect(demander('/en/atelier/meteo/app').calls).toEqual([
        { status: 301, location: '/en/projets' },
      ]);
    });

    it("passe au middleware suivant si le chemin n'est pas dans la table", () => {
      const { calls, nextCalled } = demander('/projets');

      expect(calls).toEqual([]);
      expect(nextCalled).toBeTrue();
    });
  });
});
