import { NEVER, throwError } from 'rxjs';
import ATELIERS_SERVIS from '../../../../../../contrat/ateliers-servis.gen.json';
import type { AtelierPort } from '../../../../core/ports/atelier.port';
import { refusDuBack } from '../../../../../testing/factories/serveur/probleme-http.factory';
import { REPONSE_VALIDE } from '../../../../../testing/formations/atelier-monte';
import {
  type FormationAvecSonPort,
  formationAvecSonPort,
} from '../../../../../testing/formations/formation-montee';
import { texteDe } from '../../../../../testing/texte/textes-dom';

const SLUG = 'automatiser-avec-ia';
const REFAIRE = 'automatiser-avec-ia-refaire';
const EN_ATTENTE = 'Il s’ouvre une fois votre première réponse corrigée.';
const ETAPE_DU_REFAIRE = 5;
const ATTENTE_AVANT_LE_PREMIER_ENVOI_MS = 150;
const CONSIGNE_DU_REFAIRE = ATELIERS_SERVIS[REFAIRE].fr.consigne.replace(/[ \t\n\r\f]+/g, ' ');

const partieARefaire = (page: HTMLElement): HTMLElement | null =>
  [...page.querySelectorAll<HTMLElement>('section.partie')].find(
    (partie) => texteDe(partie.querySelector('h2.partie__nom')) === 'À vous de refaire',
  ) ?? null;

const ateliers = (page: HTMLElement): HTMLElement[] => [
  ...page.querySelectorAll<HTMLElement>('app-atelier'),
];

const boutonDe = (atelier: HTMLElement | undefined): HTMLButtonElement | null =>
  atelier?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;

async function ecrireDans(
  formation: FormationAvecSonPort,
  atelier: HTMLElement | undefined,
): Promise<void> {
  const zone = atelier?.querySelector('textarea');
  if (zone) {
    zone.value = REPONSE_VALIDE;
    zone.dispatchEvent(new Event('input'));
  }
  await formation.jusqua(() => boutonDe(atelier)?.disabled === false);
}

async function envoyerDans(
  formation: FormationAvecSonPort,
  atelier: HTMLElement | undefined,
): Promise<void> {
  await ecrireDans(formation, atelier);
  boutonDe(atelier)?.click();
}

const slugsAppeles = (port: jasmine.SpyObj<AtelierPort>): string[] => [
  ...port.epreuve.calls.allArgs().map(([slug]) => slug),
  ...port.corriger.calls.allArgs().map(([slug]) => slug),
];

async function ouvrirLeRefaire(formation: FormationAvecSonPort): Promise<HTMLElement | null> {
  await envoyerDans(formation, ateliers(formation.page)[0]);
  await formation.jusqua(() => partieARefaire(formation.page)?.querySelector('textarea') != null);
  return partieARefaire(formation.page);
}

const FINS_DU_PREMIER_ENVOI: readonly (readonly [
  string,
  (port: jasmine.SpyObj<AtelierPort>) => void,
])[] = [
  ['corrigé', () => undefined],
  ['en panne', (port) => port.corriger.and.returnValue(throwError(() => refusDuBack(503)))],
  [
    'refusé par la limite',
    (port) => port.corriger.and.returnValue(throwError(() => refusDuBack(429))),
  ],
  [
    'refusé par l’anti-robot',
    (port) => port.corriger.and.returnValue(throwError(() => refusDuBack(403))),
  ],
];

describe('ETA-2 · l’atelier se refait sur un cas neuf', () => {
  it('avant toute correction → la partie annonce le refaire, sans consigne, sans champ, sans appel', async () => {
    const formation = formationAvecSonPort(SLUG);
    const { page, port } = formation;
    const partie = partieARefaire(page);
    await ecrireDans(formation, ateliers(page)[0]);

    expect(texteDe(partie).replace('À vous de refaire', '').trim()).toBe(
      `${EN_ATTENTE} Aller à l’atelier`,
    );
    expect(partie?.querySelector('textarea')).toBeNull();
    expect(texteDe(page)).not.toContain(CONSIGNE_DU_REFAIRE);
    expect(page.querySelectorAll('textarea').length).toBe(1);
    expect(slugsAppeles(port).filter((slug) => slug.endsWith('-refaire'))).toEqual([]);
  });

  for (const [fin, preparer] of FINS_DU_PREMIER_ENVOI) {
    it(`premier envoi ${fin} → l’atelier ${REFAIRE} s’ouvre avec sa consigne`, async () => {
      const formation = formationAvecSonPort(SLUG);
      preparer(formation.port);

      const partie = await ouvrirLeRefaire(formation);

      expect(texteDe(partie)).toContain(CONSIGNE_DU_REFAIRE);
      expect(texteDe(partie)).not.toContain(EN_ATTENTE);
      if (fin !== 'corrigé') {
        expect(ateliers(formation.page)[0].querySelector('details')?.open).toBeTrue();
      }
    });
  }

  it('refaire corrigé → envoyé à son slug, son premier critère en vue, sa durée comptée depuis son ouverture', async () => {
    const formation = formationAvecSonPort(SLUG);
    document.body.append(formation.page);
    await new Promise((resoudre) => setTimeout(resoudre, ATTENTE_AVANT_LE_PREMIER_ENVOI_MS));
    const partie = await ouvrirLeRefaire(formation);
    await formation.ouvrirLEtape(ETAPE_DU_REFAIRE);

    await envoyerDans(formation, partie?.querySelector<HTMLElement>('app-atelier') ?? undefined);
    await formation.jusqua(() => partie?.querySelector('.avis__critere') != null);

    const [premier, second] = formation.port.corriger.calls.allArgs();
    expect([premier[0], second[0]]).toEqual([SLUG, REFAIRE]);
    expect(formation.port.epreuve.calls.allArgs().map(([slug]) => slug)).toContain(REFAIRE);
    expect(second[1].formFillDurationMs ?? Number.POSITIVE_INFINITY).toBeLessThan(
      premier[1].formFillDurationMs ?? 0,
    );
    expect(partie?.querySelector('.avis__critere')?.checkVisibility()).toBeTrue();
    formation.page.remove();
  });

  it('refaire ouvert → son label mène à son champ, aucun id en double sur la page', async () => {
    const formation = formationAvecSonPort(SLUG);
    document.body.append(formation.page);
    const partie = await ouvrirLeRefaire(formation);
    await formation.ouvrirLEtape(ETAPE_DU_REFAIRE);

    const label = [...(partie?.querySelectorAll('label') ?? [])].find(
      (candidat) => texteDe(candidat) === 'Votre réponse',
    );
    label?.click();
    const ids = [...formation.page.querySelectorAll('[id]')].map(({ id }) => id);

    expect(label).toBeDefined();
    expect(document.activeElement).toBe(partie?.querySelector('textarea') ?? null);
    expect(ids.filter((id, rang) => ids.indexOf(id) !== rang)).toEqual([]);
    formation.page.remove();
  });

  it('nouvel envoi du premier atelier → le refaire reste ouvert', async () => {
    const formation = formationAvecSonPort(SLUG);
    await ouvrirLeRefaire(formation);
    formation.port.corriger.and.returnValue(NEVER);

    await envoyerDans(formation, ateliers(formation.page)[0]);
    await formation.jusqua(() =>
      texteDe(ateliers(formation.page)[0]).includes('Correction en cours'),
    );

    expect(texteDe(ateliers(formation.page)[0])).toContain('Correction en cours');
    expect(partieARefaire(formation.page)?.querySelector('textarea')).toBeInstanceOf(
      HTMLTextAreaElement,
    );
  });
});
