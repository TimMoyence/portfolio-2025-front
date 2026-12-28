import { expect } from '@playwright/test';
import type { Page, Route } from '@playwright/test';
import type { DerouleDuFil } from '../../src/app/core/adapters/formations/formations-fil';
import {
  zDerouleResponseDto as derouleServi,
  zFreeResponsesResponseDto as reponsesLibresServies,
  zResultatsEnDirectResponseDto as resultatsEnDirectServis,
  zSessionParticipantsResponseDto as participantsServis,
  zSessionResultsResponseDto as rapportServi,
  zTeacherAnnotationResponseDto as annotationServie,
  zTeacherAnnotationsResponseDto as annotationsServies,
} from '../../contrat/zod.gen';
import {
  zAuthResponseDto as sessionServie,
  zUserResponseDto as utilisateurServi,
} from '../../contrat/zod.gen';
import type { AnnotationFormateur } from '../../src/app/core/ports/formations.port';
import { buildAuthSession, buildAuthUser } from '../../src/testing/factories/auth.factory';
import {
  ETAT_EN_COURS,
  intercepterApi,
  rapportDeSeance,
  servirEvenements,
  servirJson,
  servirSansContenu,
} from '../fixtures';

export const SESSION = '33333333-3333-4333-8333-333333333333';
export const SLUG = 'b2-01-traitement-information-chiffree';
export const PARTICIPANT = '55555555-5555-4555-8555-555555555555';
export const ENONCE_PROBLEME = 'Le prix monte de 20 %, puis baisse de 20 %. Où arrive-t-il ?';

const FORMATEUR = buildAuthUser({
  id: '44444444-4444-4444-8444-444444444444',
  email: 'formateur@example.com',
  firstName: 'Tim',
  lastName: 'Moyence',
  roles: ['teacher'],
});

const QUESTION = {
  id: 'b2-01-a3-vote-hausse-baisse',
  enonce: ENONCE_PROBLEME,
  options: [
    { id: 'a', libelle: 'Plus bas que le départ' },
    { id: 'b', libelle: 'Égal au départ' },
  ],
};

export const ECRAN: DerouleDuFil['ecrans'][number] = {
  id: 'B2-01-A3-01-VOTE',
  type: 'fp-vote',
  titre: 'Hausse puis baisse',
  duree: 6,
  interactif: true,
  donnees: { question: QUESTION },
  notes: 'Laisser voter avant de commenter.',
  diffusion: 'seance',
  seuil: 0.7,
  corriges: [{ questionId: QUESTION.id, bonneReponse: 'a', optionId: 'a', confusions: [] }],
  questions: [{ id: QUESTION.id, enonce: ENONCE_PROBLEME, options: QUESTION.options }],
  corrigeEcran: null,
  reflexion: null,
};

export const DEROULE: DerouleDuFil = {
  id: SLUG,
  titre: 'Lire et contrôler l’information chiffrée',
  niveau: 'B2',
  duree: 210,
  concepts: ['proportions'],
  ecrans: [ECRAN, { ...ECRAN, id: 'B2-01-A3-02-REVELATION', titre: 'La compensation' }],
};

const STATISTIQUES = {
  tauxParticipation: 0.92,
  tauxReussite: 0.64,
  questionsProblemes: [QUESTION.id],
};

const RAPPORT = rapportDeSeance({
  courseSlug: SLUG,
  code: '4821',
  conceptsFragiles: [{ concept: 'taux-evolution', libelle: 'Taux d’évolution', effectif: 9 }],
  resultats: {
    participants: 24,
    confusions: [],
    questions: [
      {
        questionId: QUESTION.id,
        ecranId: ECRAN.id,
        type: 'vote',
        noteCompte: true,
        total: 24,
        correctes: 9,
        neSaitPas: 1,
        confusions: [],
        parOption: { a: 9, b: 15 },
        scoreMoyen: 0.375,
        parCle: null,
        confusionDominante: null,
        part: 0.375,
        sousLeSeuil: true,
        repris: 0,
        remediation: null,
      },
    ],
  },
  statistiques: STATISTIQUES,
});

function votesPartages({ ecrans }: DerouleDuFil) {
  const [modele] = RAPPORT.resultats.questions;
  return resultatsEnDirectServis.parse({
    participants: 2,
    questions: ecrans.flatMap((ecran) =>
      ecran.questions.map(({ id, options }) => ({
        ...modele,
        questionId: id,
        ecranId: ecran.id,
        type: options === null ? 'numeric' : 'vote',
        total: 2,
        correctes: 1,
        neSaitPas: 0,
        parOption:
          options === null
            ? null
            : Object.fromEntries(options.slice(0, 2).map((option) => [option.id, 1])),
      })),
    ),
    confusions: [],
    statistiques: STATISTIQUES,
    bareme: RAPPORT.bareme,
    jalons: {},
    enigmes: [],
  });
}

const ETAT_DU_FLUX = { ...ETAT_EN_COURS, participants: 24 };

type Corps = Record<string, unknown>;

interface SaisieAnnotation {
  readonly screenId: string;
  readonly note: string;
}

function annotationDuFormateur(saisie: SaisieAnnotation, rang: number): AnnotationFormateur {
  return {
    id: `55555555-5555-4555-8555-${String(rang + 1).padStart(12, '0')}`,
    sessionId: SESSION,
    teacherId: FORMATEUR.id,
    screenId: saisie.screenId,
    note: saisie.note,
    updatedAt: `2026-09-20T09:0${rang + 1}:00.000Z`,
  };
}

interface Journal {
  readonly annotations: () => readonly SaisieAnnotation[];
  readonly bilansExportes: () => number;
}

interface SeanceServie {
  readonly deroule?: DerouleDuFil;
  readonly etat?: Partial<typeof ETAT_EN_COURS>;
  readonly votes?: boolean;
}

export async function installerLePupitre(
  page: Page,
  { deroule = DEROULE, etat = {}, votes = false }: SeanceServie = {},
): Promise<Journal> {
  const annotations: SaisieAnnotation[] = [];
  let bilansExportes = 0;
  let ecranPilote = etat.ecranCourant ?? 0;

  const pilotageApplique = async (route: Route, corps: Corps): Promise<void> => {
    if (typeof corps['ecran'] === 'number') {
      ecranPilote = corps['ecran'];
    }
    await servirSansContenu(route);
  };

  const annotationEnregistree = async (route: Route, saisie: SaisieAnnotation): Promise<void> => {
    annotations.push(saisie);
    await servirJson(
      route,
      annotationServie,
      annotationDuFormateur(saisie, annotations.length - 1),
      201,
    );
  };

  const ecritures = new Map<string, (route: Route, corps: Corps) => Promise<void>>([
    [
      `POST ${SESSION}/annotations`,
      (route, corps) => annotationEnregistree(route, corps as unknown as SaisieAnnotation),
    ],
    [`PATCH ${SESSION}/control`, pilotageApplique],
  ]);

  const lectures = new Map<string, (route: Route) => Promise<void>>([
    ['/auth/me', (route) => servirJson(route, utilisateurServi, FORMATEUR)],
    [`/sessions/${SESSION}/results`, (route) => servirJson(route, rapportServi, RAPPORT)],
    [`/sessions/${SESSION}/deroule`, (route) => servirJson(route, derouleServi, deroule)],
    [
      `/sessions/${SESSION}/free-responses`,
      (route) => servirJson(route, reponsesLibresServies, { responses: [] }),
    ],
    [
      `/sessions/${SESSION}/annotations`,
      (route) =>
        servirJson(route, annotationsServies, {
          annotations: annotations.map(annotationDuFormateur),
        }),
    ],
    [
      `/sessions/${SESSION}/participants`,
      (route) =>
        servirJson(route, participantsServis, {
          participants: [{ id: PARTICIPANT, prenom: 'Léa', nom: 'Dubois', evince: false }],
        }),
    ],
  ]);

  await intercepterApi(page, async (route, chemin, methode) => {
    const ecriture = [...ecritures].find(
      ([cle]) => cle.startsWith(`${methode} `) && chemin.endsWith(cle.split(' ')[1] ?? ''),
    );
    const lecture = [...lectures].find(([cle]) => methode === 'GET' && chemin.endsWith(cle));

    if (methode === 'POST' && chemin.endsWith('/auth/refresh')) {
      await servirJson(
        route,
        sessionServie,
        buildAuthSession({ accessToken: 'jeton-formateur', expiresIn: 900, user: FORMATEUR }),
      );
    } else if (ecriture !== undefined) {
      await ecriture[1](route, (route.request().postDataJSON() ?? {}) as Corps);
    } else if (chemin.endsWith(`/sessions/${SESSION}/report`)) {
      bilansExportes += 1;
      await servirJson(route, rapportServi, RAPPORT);
    } else if (chemin.includes(`/sessions/${SESSION}/`) && chemin.endsWith('stream')) {
      await servirEvenements(route, [
        ['etat', { ...ETAT_DU_FLUX, ...etat, ecranCourant: ecranPilote }],
        ...(votes ? [['resultats', votesPartages(deroule)] as const] : []),
      ]);
    } else if (lecture !== undefined) {
      await lecture[1](route);
    } else {
      await servirSansContenu(route);
    }
  });

  await page.goto('/');

  return {
    annotations: () => annotations,
    bilansExportes: () => bilansExportes,
  };
}

export async function ouvrirLePupitre(page: Page): Promise<void> {
  await page.goto(`/cours/presenter/${SLUG}?seance=${SESSION}`);
  await expect(page.getByTestId('presentateur-notes')).toBeVisible();
}
