import { expect, test, type Page } from '@playwright/test';
import type {
  DerouleDuFil,
  SujetDuFil,
} from '../../../src/app/core/adapters/formations/formations-fil';
import {
  zDerouleResponseDto as derouleServi,
  zSessionResultsResponseDto as rapportServi,
  zSubmitAnswerResponseDto as verdictReponseServi,
  zSujetResponseDto as sujetServi,
} from '../../../contrat/zod.gen';
import {
  zAuthResponseDto as sessionServie,
  zUserResponseDto as utilisateurServi,
} from '../../../contrat/zod.gen';
import type { AuthSession } from '../../../src/app/core/models/auth.model';
import { buildVerdictServi } from '../../../src/testing/factories/formations/reponse-relue.factory';
import { buildAuthSession, buildAuthUser } from '../../../src/testing/factories/auth.factory';
import {
  ETAT_EN_COURS,
  intercepterApi,
  rapportDeSeance,
  remplirLaJonction,
  servirFlux,
  servirJson,
  servirLaJonction,
  servirRefus,
  servirSansContenu,
} from '../../fixtures';

const SESSION = '11111111-1111-4111-8111-111111111111';
const PARTICIPANT = '22222222-2222-4222-8222-222222222222';
const JETON = 'participant-token';
const CODE = '4821';
const REPONSE_LENTE_MS = 4000;
const PREMIER_RENOUVELLEMENT_LENT_MS = 1000;

const QUESTION = {
  id: 'Q-CAP-03',
  enonce: 'Un capital de 1 000 € placé à 4 % pendant 10 ans vaut environ :',
  options: [
    { id: 'a', libelle: '1 400 €' },
    { id: 'b', libelle: '1 480,24 €' },
    { id: 'c', libelle: '10 400 €' },
  ],
};

const ECRAN_DE_VOTE = {
  id: 'ecran-1',
  type: 'fp-vote',
  titre: null,
  duree: 180,
  interactif: true,
  donnees: { question: QUESTION },
} as const;

const SUJET: SujetDuFil = {
  id: 'b2-01-traitement-information-chiffree',
  titre: 'Décider avec des taux fiables',
  niveau: 'B2',
  duree: 195,
  concepts: ['proportions', 'taux', 'evolutions'],
  ecrans: [
    ECRAN_DE_VOTE,
    {
      id: 'ecran-2',
      type: 'ecran-verrouille',
      titre: null,
      duree: 180,
      interactif: false,
      donnees: {},
    },
  ],
};

const DEROULE: DerouleDuFil = {
  ...SUJET,
  ecrans: [
    {
      ...ECRAN_DE_VOTE,
      notes: 'Faire verbaliser la différence entre taux simple et composé.',
      diffusion: 'seance',
      seuil: 0.7,
      corriges: [
        {
          questionId: QUESTION.id,
          bonneReponse: 'b',
          optionId: 'b',
          confusions: [{ id: 'interet-simple', libelle: 'Intérêt simple' }],
        },
      ],
      questions: [{ id: QUESTION.id, enonce: QUESTION.enonce, options: QUESTION.options }],
      corrigeEcran: null,
      reflexion: null,
    },
  ],
};

const FORMATRICE = buildAuthUser({
  id: 'teacher-1',
  email: 'formateur@example.com',
  firstName: 'Anne',
  lastName: 'Formateur',
  roles: ['teacher'],
});

function accesFormatrice(accessToken: string): AuthSession {
  return buildAuthSession({ accessToken, expiresIn: 900, user: FORMATRICE });
}

async function installerApiEtudiant(
  page: Page,
  options: { readonly sujetLent?: boolean; readonly fluxRefuse?: boolean } = {},
): Promise<{ readonly flux: () => number; readonly reponses: () => number }> {
  let fluxOuverts = 0;
  let reponses = 0;

  await intercepterApi(page, async (route, chemin, methode) => {
    if (chemin.endsWith(`/sessions/${CODE}/join`) && methode === 'POST') {
      await servirLaJonction(route, {
        participantId: PARTICIPANT,
        sessionId: SESSION,
        ecranCourant: 0,
        jeton: JETON,
      });
    } else if (chemin.endsWith(`/sessions/${SESSION}/sujet`) && methode === 'GET') {
      if (options.sujetLent) {
        await new Promise((resolve) => setTimeout(resolve, REPONSE_LENTE_MS));
      }
      await servirJson(route, sujetServi, SUJET);
    } else if (chemin.endsWith(`/sessions/${SESSION}/stream`) && methode === 'GET') {
      fluxOuverts += 1;
      if (options.fluxRefuse) {
        await servirRefus(route, 429, { title: 'Flux refusé' });
      } else {
        await servirFlux(route, ETAT_EN_COURS);
      }
    } else if (chemin.endsWith(`/sessions/${SESSION}/answers`) && methode === 'POST') {
      reponses += 1;
      await servirJson(route, verdictReponseServi, buildVerdictServi(), 201);
    } else {
      await route.continue();
    }
  });

  return { flux: () => fluxOuverts, reponses: () => reponses };
}

async function rejoindre(page: Page): Promise<void> {
  await page.goto('/cours/rejoindre');
  await remplirLaJonction(page, CODE);
}

test.describe('Séance de cours dans un navigateur réel', () => {
  test('le poste attend avant le démarrage puis retrouve ses activités après coupure réseau', async ({
    page,
  }) => {
    const api = await installerApiEtudiant(page);
    await rejoindre(page);

    await expect(page.getByTestId('etudiant-seance')).toBeVisible();
    await expect(page.locator('app-slide-activity')).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.locator('fp-vote [data-testid="option"]').first().click();
    await expect(page.getByTestId('etudiant-hors-ligne')).toBeVisible();
    expect(api.reponses()).toBe(0);

    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('etudiant-hors-ligne')).toBeHidden();
    await expect(page.locator('fp-vote [data-testid="verdict"]')).toBeVisible();
    await expect(page.locator('fp-vote [data-testid="option"]').first()).toBeDisabled();
    expect(api.reponses()).toBe(1);
  });

  test('signale un flux refusé au lieu de laisser croire que la séance attend le formateur', async ({
    page,
  }) => {
    await installerApiEtudiant(page, { fluxRefuse: true });
    await rejoindre(page);

    await expect(page.getByTestId('etudiant-flux-refuse')).toHaveAttribute('data-statut', '429');
    await expect(page.getByTestId('etudiant-attente')).toBeHidden();
  });

  test('affiche le chargement pendant une réponse serveur lente sur un écran étroit', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installerApiEtudiant(page, { sujetLent: true });
    await rejoindre(page);

    await expect(page.getByTestId('etudiant-chargement')).toBeVisible();
    await expect(page.getByTestId('etudiant-seance')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test('reprend un pupitre rechargé avec son déroulé et son flux', async ({ page }) => {
    await intercepterApi(page, async (route, chemin) => {
      if (chemin.endsWith('/auth/refresh')) {
        await servirJson(route, sessionServie, accesFormatrice('teacher-token'));
      } else if (chemin.endsWith('/auth/me')) {
        await servirJson(route, utilisateurServi, FORMATRICE);
      } else if (chemin.endsWith(`/sessions/${SESSION}/results`)) {
        await servirJson(
          route,
          rapportServi,
          rapportDeSeance({
            code: CODE,
            ouverteLe: '2026-09-15T08:00:00.000Z',
            fermeeLe: '2026-09-15T10:00:00.000Z',
            resultats: { participants: 1, questions: [], confusions: [] },
          }),
        );
      } else if (chemin.endsWith(`/sessions/${SESSION}/deroule`)) {
        await servirJson(route, derouleServi, DEROULE);
      } else if (chemin.endsWith(`/sessions/${SESSION}/presenter-stream`)) {
        await servirFlux(route, ETAT_EN_COURS);
      } else {
        await route.continue();
      }
    });

    const url = `/cours/presenter/b2-01-traitement-information-chiffree?seance=${SESSION}`;
    await page.goto(url);
    await expect(page.getByTestId('presentateur-code')).toHaveText(CODE);
    await expect(page.getByTestId('presentateur-titre')).toHaveText(DEROULE.titre);

    await page.reload();
    await expect(page.getByTestId('presentateur-code')).toHaveText(CODE);
    await expect(page.getByTestId('presentateur-flux')).toHaveAttribute(
      'data-etat',
      /connecte|reconnexion/,
    );
  });

  test('renouvelle un accès après plus de quinze minutes dans le navigateur', async ({ page }) => {
    let renouvellements = 0;
    await page.clock.install();
    await intercepterApi(page, async (route, chemin) => {
      if (chemin.endsWith('/auth/refresh')) {
        renouvellements += 1;
        if (renouvellements === 1) {
          await new Promise((fin) => setTimeout(fin, PREMIER_RENOUVELLEMENT_LENT_MS));
        }
        await servirJson(route, sessionServie, accesFormatrice(`renewed-${renouvellements}`));
      } else {
        await route.continue();
      }
    });
    await page.addInitScript(() => {
      localStorage.setItem(
        'fp.identite',
        JSON.stringify({
          studentKey: '33333333-3333-4333-8333-333333333333',
          prenom: 'Lea',
          nom: 'Dubois',
          email: 'lea.dubois@example.com',
        }),
      );
    });

    const premierRenouvellement = page.waitForResponse((reponse) =>
      reponse.url().endsWith('/auth/refresh'),
    );
    await page.goto('/profil');
    await premierRenouvellement;
    await expect(page.locator('body')).not.toContainText('Se connecter');
    await page.clock.fastForward(930_000);
    await expect.poll(() => renouvellements).toBe(2);
    await expect(page.locator('body')).not.toContainText('Se connecter');
  });
});

test('R3 · envoie le visiteur sans session de la page du cours au rattachement étudiant', async ({
  page,
}) => {
  await intercepterApi(page, async (route, chemin) => {
    if (chemin.endsWith('/auth/refresh')) {
      await servirRefus(route, 401, { status: 401, code: 'REFRESH_ABSENT' });
    } else {
      await servirSansContenu(route);
    }
  });

  await page.goto('/formations/b2-01-traitement-information-chiffree');

  await expect(page).toHaveURL(/\/cours\/rejoindre\?cours=b2-01-traitement-information-chiffree$/);
  await expect(page.getByLabel('Code de la séance')).toBeVisible();
});

test('le parcours de rattachement reste utilisable sur un profil téléphone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installerApiEtudiant(page);
  await rejoindre(page);
  await expect(page.getByTestId('etudiant-seance')).toBeVisible();
  await expect(page.getByTestId('etudiant-titre')).toHaveText(SUJET.titre);
});
