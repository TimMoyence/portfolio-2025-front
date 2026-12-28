import { expect, test, type Page } from '@playwright/test';
import {
  mesurerLaToile,
  PART_LISIBLE,
  type ToileMesuree,
} from '../../cours/seance-lisible/toile-mesuree';
import type { DonneesFpPlot, DonneesFpPro } from '../../../contrat/types.gen';
import type { EcranDeroule } from '../../../src/cours/content/types';
import { instantaneDe } from '../../impression/livret-imprime';
import {
  URL_API,
  avancerLePupitre,
  cloturerDepuisLePupitre,
  ouvrirLePupitre,
  posteDansSonNavigateur,
  surLEcran,
} from '../contexte';
import {
  aUneJumelle,
  attendreLaRevelation,
  interagirAvecLEcran,
  natureDeLEcran,
  passerALaPhase,
  preparerDepuisLePupitre,
  repondreSansVerdict,
  revelerDepuisLePupitre,
  seTromperPuisSeReprendre,
  type NatureDEcran,
  type Revelation,
} from '../interactions';

const COURS_REFONDUS = [
  'b1-05',
  'b1-06',
  'b1-07',
  'b1-08',
  'b1-09',
  'b1-10',
  'b1-11',
  'b1-12',
  'b2-08',
  'b2-09',
] as const;

const EPREUVE = 'b1-12';

const SE_REPREND = { cours: 'b2-08', ecran: 'B2-08-A2-06-EXERCICE' };

const TELEPHONE = { width: 375, height: 664 };
const PORTABLE = { width: 1440, height: 813 };
const VIDEOPROJECTEUR = { width: 1512, height: 860 };

const REVELATION_ATTENDUE: Partial<Record<NatureDEcran, Revelation>> = {
  questionnaire: 'correction',
  'fp-vote': 'correction',
  'fp-numeric': 'correction',
  'fp-sheet': 'feuille',
  'fp-table-build': 'tableau',
  'fp-worked': 'etayage',
  'fp-worked-pilote': 'etayage',
};

async function champsServisPresents(poste: Page, { id, type, donnees }: EcranDeroule) {
  const zone = poste.getByTestId('cours-contenu');
  if (type === 'fp-pro') {
    const { cas } = donnees as DonneesFpPro;
    await expect(zone.locator('fp-pro textarea[data-question]'), id).toHaveCount(
      cas.questionsLibres?.length ?? 0,
    );
  }
  if (type === 'fp-plot') {
    const { definition } = donnees as DonneesFpPlot;
    await expect(zone.locator('fp-plot input[data-testid="curseur"]'), id).toHaveCount(
      definition.parametres.length,
    );
  }
}

function surveiller(page: Page, nom: string, incidents: string[]): void {
  const api = new URL(URL_API).pathname;
  page.on('pageerror', ({ message }) => incidents.push(`${nom} : ${message}`));
  page.on('response', (reponse) => {
    if (reponse.status() >= 400 && new URL(reponse.url()).pathname.startsWith(api)) {
      incidents.push(`${nom} : ${reponse.status()} ${reponse.url()}`);
    }
  });
}

function debordementDeLaPage(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

async function lisibleAuPoste(poste: Page, ecran: string): Promise<void> {
  await expect
    .poll(async () => (await mesurerLaToile(poste, { defilementAdmis: true })).coupes, {
      message: `${ecran} coupé au poste`,
    })
    .toEqual([]);
  expect(await debordementDeLaPage(poste), `${ecran} déborde en largeur`).toBeLessThanOrEqual(0);
}

async function lisibleEnProjection(scene: Page, ecran: string): Promise<void> {
  const defauts = ({ coupes, texteCourant }: ToileMesuree): readonly string[] =>
    texteCourant < PART_LISIBLE ? [...coupes, `texte à ${texteCourant.toFixed(4)}`] : coupes;
  await expect
    .poll(async () => defauts(await mesurerLaToile(scene)), { message: `${ecran} en projection` })
    .toEqual([]);
}

test.describe.configure({ mode: 'parallel' });

test.use({ actionTimeout: 15_000 });

for (const cours of COURS_REFONDUS) {
  test(`CAP-1 · la séance entière du ${cours.toUpperCase()}`, async ({ browser, page }) => {
    test.setTimeout(900_000);
    const { deroule } = instantaneDe(cours);
    const total = deroule.ecrans.length;
    const incidents: string[] = [];
    surveiller(page, 'pupitre', incidents);

    const seance = await ouvrirLePupitre(page, deroule.id);
    const telephone = await posteDansSonNavigateur(browser, seance, 70);
    await telephone.setViewportSize(TELEPHONE);
    const portable = await posteDansSonNavigateur(browser, seance, 71);
    await portable.setViewportSize(PORTABLE);
    const postes = [telephone, portable];
    surveiller(telephone, 'téléphone', incidents);
    surveiller(portable, 'portable', incidents);
    const scene = await page.context().newPage();
    await scene.setViewportSize(VIDEOPROJECTEUR);
    surveiller(scene, 'projection', incidents);
    await scene.goto(`/fr/cours/presenter/${deroule.id}/scene/${seance.sessionId}`);

    await page.getByTestId('presentateur-demarrer').click();
    for (const [rang, ecran] of deroule.ecrans.entries()) {
      await test.step(ecran.id, async () => {
        await avancerLePupitre(page, Math.max(0, rang - 1), rang, total);
        await Promise.all(postes.map((poste) => surLEcran(poste, rang, total)));
        await expect(scene.locator('.scene-counter')).toHaveText(`${rang + 1} / ${total}`);
        const [nature, natureDuPortable] = await Promise.all(postes.map(natureDeLEcran));
        expect(natureDuPortable, `${ecran.id} diffère entre les postes`).toBe(nature);
        expect(nature, `${ecran.id} est servi verrouillé`).not.toBe('verrouille');
        await Promise.all(postes.map((poste) => champsServisPresents(poste, ecran)));
        await Promise.all([
          ...postes.map((poste) => lisibleAuPoste(poste, ecran.id)),
          lisibleEnProjection(scene, ecran.id),
        ]);

        await preparerDepuisLePupitre(page);
        const bonne = ecran.corriges.at(0)?.optionId;
        if (cours === EPREUVE && nature === 'questionnaire') {
          await Promise.all(postes.map(repondreSansVerdict));
        } else if (ecran.id === SE_REPREND.ecran && typeof bonne === 'string') {
          await Promise.all(
            postes.map((poste, rang) => seTromperPuisSeReprendre(poste, bonne, rang)),
          );
        } else {
          await Promise.all(postes.map((poste, rang) => interagirAvecLEcran(poste, nature, rang)));
        }

        const jumelle = await aUneJumelle(page);
        if (jumelle) {
          await passerALaPhase(page, 'Question 2');
          await Promise.all(
            postes.map((poste, rang) => interagirAvecLEcran(poste, 'fp-vote', rang)),
          );
        }
        const revelation = await revelerDepuisLePupitre(page);
        expect(revelation, `révélation de ${ecran.id}`).toBe(
          REVELATION_ATTENDUE[nature] ?? revelation,
        );
        await Promise.all(
          postes.map((poste) =>
            attendreLaRevelation(poste, nature, jumelle ? 'jumelle' : revelation),
          ),
        );
        await Promise.all([
          ...postes.map((poste) => lisibleAuPoste(poste, `${ecran.id} corrigé`)),
          lisibleEnProjection(scene, `${ecran.id} corrigé`),
        ]);
      });
    }

    await cloturerDepuisLePupitre(page, seance, postes);
    for (const poste of postes) {
      await expect(poste.getByTestId('bilan-telecharger')).toBeVisible();
      await expect(poste.getByTestId('bilan-question').first()).toBeVisible();
      expect(await debordementDeLaPage(poste)).toBeLessThanOrEqual(0);
    }
    if (cours === SE_REPREND.cours) {
      const reprise = telephone
        .getByTestId('bilan-acquis')
        .getByTestId('bilan-question')
        .filter({ hasText: 'repris au second essai' });
      await expect(reprise).toHaveCount(1);
    }
    expect(incidents).toEqual([]);
    await Promise.all(postes.map((poste) => poste.context().close()));
  });
}
