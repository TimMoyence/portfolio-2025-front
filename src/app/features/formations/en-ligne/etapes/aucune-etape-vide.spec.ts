import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import {
  AVIS_RENDU,
  type createAtelierPortStub,
} from '../../../../../testing/factories/formations/atelier.factory';
import { refusDuBack } from '../../../../../testing/factories/serveur/probleme-http.factory';
import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import {
  atelierCorrige,
  etapesMontees,
  etapesRouvertes,
  type EtapesMontees,
} from '../../../../../testing/formations/etapes-montees';
import { hypothesesDe } from '../../../../../testing/formations/hypotheses-montees';
import { texteDe, textes } from '../../../../../testing/texte/textes-dom';
import {
  FORMATIONS_EN_LIGNE,
  type SlugDeFormation,
} from '../../../../core/config/formations/formations-en-ligne';
import { ATELIER_PORT } from '../../../../core/ports/atelier.port';
import { cleDuProgres, garderLeProgres, PROGRES_NEUF } from '../reprise/progres';

const A_HYPOTHESES = 'prompt-grand-public';
const A_CAS_REEL = 'automatiser-avec-ia';

const enLigne = (texte: string): string => texte.replace(/[ \t\n\r\f]+/g, ' ').trim();

const ateliersDe = (montees: EtapesMontees): readonly HTMLElement[] => [
  ...montees.etape().querySelectorAll<HTMLElement>('app-atelier'),
];

const port = (): ReturnType<typeof createAtelierPortStub> =>
  TestBed.inject(ATELIER_PORT) as ReturnType<typeof createAtelierPortStub>;

async function envoyer(montees: EtapesMontees, rang: number): Promise<void> {
  const atelier = ateliersDe(montees)[rang];
  const zone = atelier.querySelector('textarea');
  if (zone !== null) {
    zone.value = REPONSE_VALIDE;
    zone.dispatchEvent(new Event('input'));
  }
  await montees.reposer();
  const avant = port().corriger.calls.count();
  atelier.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
  for (let essai = 0; essai < 100 && port().corriger.calls.count() === avant; essai += 1) {
    await montees.reposer();
  }
  await montees.reposer();
  expect(port().corriger.calls.count()).toBeGreaterThan(avant);
}

describe('ESS-4 · aucune étape vide', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('formation à hypothèses → Départ, six hypothèses, Atelier, Bilan', async () => {
    const montees = await etapesMontees(A_HYPOTHESES);

    expect(montees.etapes().length).toBe(9);
    expect(textes(montees.page, '.repere ol a')).toEqual([
      'Départ',
      ...hypothesesDe(A_HYPOTHESES).map(({ nom }) => enLigne(nom)),
      'Atelier',
      'Bilan',
    ]);
  });

  it('formation à cas réel → le bilan suit « Comprendre »', async () => {
    expect(textes((await etapesMontees(A_CAS_REEL)).page, '.repere ol a').slice(-4)).toEqual([
      'Atelier',
      'Le cas réel',
      'Comprendre',
      'Bilan',
    ]);
  });

  for (const [etape, repere] of [
    [3, 'Hypothèse 2 sur 6 · encore 20 min'],
    [8, 'Atelier · encore 6 min'],
  ] as const) {
    it(`étape ${etape} → « ${repere} »`, async () => {
      expect((await etapesMontees(A_HYPOTHESES, `/#etape-${etape}`)).repere()).toBe(repere);
    });
  }

  for (const { slug } of FORMATIONS_EN_LIGNE) {
    it(`${slug}, atelier jamais corrigé → un seul atelier, aucune phrase d’attente`, async () => {
      const { page } = await etapesMontees(slug);

      expect(page.querySelectorAll('app-atelier').length).toBe(1);
      expect(texteDe(page)).not.toContain('Il s’ouvre une fois votre première réponse corrigée.');
      expect(texteDe(page)).not.toContain('Aller à l’atelier');
      expect(texteDe(page)).not.toContain('À vous de refaire');
    });
  }

  it('atelier corrigé → le second sous le premier, sous un h3, « Continuer », encore là après rechargement', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);

    expect(ateliersDe(montees).length).toBe(2);
    expect(textes(montees.etape(), 'h3')).toContain('À vous de refaire');
    expect(montees.liens()).toEqual(['Précédent', 'Continuer']);

    const rouvertes = await etapesRouvertes(A_CAS_REEL, '/#etape-2');

    expect(ateliersDe(rouvertes).length).toBe(2);
    expect(rouvertes.liens()).toEqual(['Précédent', 'Continuer']);
  });

  it('tous les critères « À vérifier vous-même » → le second atelier s’ouvre aussi', async () => {
    const montees = await etapesMontees(A_CAS_REEL, '/#etape-2');
    port().corriger.and.returnValue(
      of({
        ...AVIS_RENDU,
        criteres: AVIS_RENDU.criteres.map(({ id, intitule }) => ({
          id,
          intitule,
          etat: 'a_verifier' as const,
        })),
      }),
    );
    await envoyer(montees, 0);

    expect(ateliersDe(montees).length).toBe(2);
  });

  for (const code of [503, 429, 403]) {
    for (const [slug, etape, suivante] of [
      [A_HYPOTHESES, 8, 'Bilan'],
      [A_CAS_REEL, 2, 'Le cas réel'],
    ] as const) {
      it(`${slug}, premier envoi refusé (${code}) → un seul atelier, corrigé ouvert, « Passer » vers « ${suivante} »`, async () => {
        const montees = await etapesMontees(slug, `/#etape-${etape}`);
        port().corriger.and.returnValue(throwError(() => refusDuBack(code)));
        await envoyer(montees, 0);

        expect(ateliersDe(montees).length).toBe(1);
        expect(montees.etape().querySelector('details')?.open).toBeTrue();
        expect(montees.liens()).toEqual(['Précédent', 'Passer']);

        await montees.suivre('Passer');

        expect(texteDe(montees.etape().querySelector('h2'))).toBe(suivante);
      });
    }
  }

  for (const [echec, issue] of [
    ['503', throwError(() => refusDuBack(503))],
    ['429', throwError(() => refusDuBack(429))],
    ['403', throwError(() => refusDuBack(403))],
    ['« indisponible »', of({ statut: 'indisponible' as const })],
  ] as const) {
    it(`atelier corrigé, puis envoi en échec (${echec}) → second atelier ouvert, « Continuer », correction encore affichée`, async () => {
      const montees = await atelierCorrige(A_CAS_REEL);
      const correction = textes(ateliersDe(montees)[0], '.avis__critere');
      port().corriger.and.returnValue(issue);
      await envoyer(montees, 0);
      const message = (): string => texteDe(ateliersDe(montees)[0].querySelector('[role="alert"]'));
      for (let essai = 0; essai < 100 && message() === ''; essai += 1) await montees.reposer();

      expect(message()).not.toBe('');
      expect(correction.length).toBe(AVIS_RENDU.criteres.length);
      expect(textes(ateliersDe(montees)[0], '.avis__critere')).toEqual(correction);
      expect(ateliersDe(montees).length).toBe(2);
      expect(montees.liens()).toEqual(['Précédent', 'Continuer']);
    });
  }

  it('progression effacée ailleurs pendant qu’on écrit dans le second atelier → il reste, son texte aussi', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    const zone = ateliersDe(montees)[1].querySelector('textarea');
    if (zone !== null) zone.value = REPONSE_VALIDE;
    zone?.dispatchEvent(new Event('input'));
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    await montees.reposer();

    expect(ateliersDe(montees)[1]?.querySelector('textarea')?.value).toBe(REPONSE_VALIDE);
  });

  it('« Tout effacer » ici → un seul atelier', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    await montees.aller(`/#etape-${montees.etapes().length}`);
    await montees.presser('Tout effacer');

    expect(montees.page.querySelectorAll('app-atelier').length).toBe(1);
  });

  it('les deux ateliers corrigés → le bilan les nomme « Atelier » et « À refaire »', async () => {
    const montees = await atelierCorrige(A_CAS_REEL);
    await envoyer(montees, 1);

    expect(
      port()
        .corriger.calls.allArgs()
        .map(([slug]) => slug),
    ).toEqual([A_CAS_REEL, `${A_CAS_REEL}-refaire`]);

    await montees.aller(`/#etape-${montees.etapes().length}`);

    expect(textes(montees.etape(), '.criteres h4')).toEqual(['Atelier', 'À refaire']);
  });

  it('étape gardée ou demandée au-delà de la dernière → Départ et « Commencer »', async () => {
    const demandee = await etapesMontees(A_HYPOTHESES, '/#etape-10');

    expect(demandee.affichees()).toEqual([1]);
    expect(demandee.liens()).toEqual(['Commencer']);

    garderLeProgres(A_HYPOTHESES, { ...PROGRES_NEUF, etape: 10 });
    const gardee = await etapesRouvertes(A_HYPOTHESES);

    expect(gardee.affichees()).toEqual([1]);
    expect(gardee.liens()).toEqual(['Commencer']);
  });

  for (const [cas, criteres, ateliers] of [
    ['critères du seul second atelier', { refaire: { source: 'reussi' } }, 2],
    ['ancien stockage sans critère', { atelier: {} }, 1],
  ] as const) {
    it(`${cas} → ${ateliers} atelier(s), « Passer »`, async () => {
      garderLeProgres(A_CAS_REEL, { ...PROGRES_NEUF, etape: 2, criteres });
      expect(localStorage.getItem(cleDuProgres(A_CAS_REEL))).not.toBeNull();
      const montees = await etapesMontees(A_CAS_REEL satisfies SlugDeFormation, '/#etape-2');

      expect(ateliersDe(montees).length).toBe(ateliers);
      expect(montees.liens()).toEqual(['Précédent', 'Passer']);
    });
  }
});
