import { expect } from '@playwright/test';
import type { APIRequestContext, APIResponse, Cookie, Page } from '@playwright/test';

import { connecterLeFormateur as connecterLeFormateurALApi } from '../../scripts/banc/amorcage.mjs';

export const URL_API = process.env['BANC_URL_API'] ?? 'http://127.0.0.1:3010/api/v1/portfolio25';

export const URL_FRONT = process.env['BANC_URL_FRONT'] ?? 'http://localhost:4010';

const SLUG_B2 = process.env['BANC_COURS'] || 'b2-01-traitement-information-chiffree';

export const CODE_DU_COURS = SLUG_B2.slice(0, 5).toUpperCase();

const EN_TETE_JETON = 'x-participant-token';

const IDENTIFIANTS_FORMATEUR = {
  email: process.env['BANC_FORMATEUR_EMAIL'] ?? 'formateur.banc@example.test',
  motDePasse: process.env['BANC_FORMATEUR_MOTDEPASSE'] ?? '',
};

export interface Seance {
  readonly sessionId: string;
  readonly code: string;
}

export interface Poste {
  readonly participantId: string;
  readonly jeton: string;
  readonly identite: Identite;
}

export interface Identite {
  readonly prenom: string;
  readonly nom: string;
  readonly email: string;
}

export interface QuestionDuCours {
  readonly activiteId: string;
  readonly options: readonly string[];
}

export interface EcranRepere {
  readonly rang: number;
  readonly id: string;
}

export interface EcranDuCours extends QuestionDuCours, EcranRepere {
  readonly jumelle: QuestionDuCours | null;
}

export interface ReponseDuCours extends EcranRepere {
  readonly questionId: string;
  readonly valeur: string | number;
}

export type NatureLibre = 'reflection' | 'fp-pro';

export interface ReponseLibreDuCours extends EcranDuCours {
  readonly nature: NatureLibre;
}

export interface ReleveDuCours {
  readonly total: number;
  readonly ecrans: readonly string[];
  readonly questions: readonly EcranDuCours[];
  readonly votes: readonly EcranDuCours[];
  readonly votesJumeles: readonly EcranDuCours[];
  readonly reponses: readonly ReponseDuCours[];
  readonly reponsesLibres: readonly ReponseLibreDuCours[];
  readonly rappelsEspaces: readonly EcranRepere[];
  readonly recitsSansActivite: readonly EcranRepere[];
}

const RANG_DU_RELEVE = 90;

const PRENOMS = ['Lea', 'Noe', 'Ines', 'Youn', 'Mila', 'Sacha', 'Anouk'];

export function identiteDuPoste(rang: number): Identite {
  return {
    prenom: PRENOMS[rang % PRENOMS.length],
    nom: `Poste${rang}`,
    email: `poste${rang}@example.test`,
  };
}

let jetonPartage: Promise<string> | null = null;

let jetonCourant = process.env['BANC_JETON_FORMATEUR'] ?? '';

const MARGE_AVANT_EXPIRATION_MS = 120_000;

function expireBientot(jeton: string): boolean {
  const charge = jeton.split('.').at(1);
  if (charge === undefined) {
    return true;
  }
  const { exp } = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8')) as {
    exp?: number;
  };
  return exp === undefined || exp * 1000 - Date.now() < MARGE_AVANT_EXPIRATION_MS;
}

export function jetonDuFormateur(request: APIRequestContext): Promise<string> {
  if (jetonCourant !== '' && !expireBientot(jetonCourant)) {
    return Promise.resolve(jetonCourant);
  }
  jetonPartage ??= connecterLeFormateurALApi({
    appeler: async (url, { method, headers, body }) => {
      const reponse = await request.fetch(url, { method, headers, data: body });
      return { status: reponse.status(), text: () => reponse.text(), json: () => reponse.json() };
    },
    urlApi: URL_API,
    identifiants: IDENTIFIANTS_FORMATEUR,
  }).then((jeton) => {
    jetonCourant = jeton;
    jetonPartage = null;
    return jeton;
  });
  return jetonPartage;
}

export function entetesDuFormateur(jeton: string): Record<string, string> {
  return { authorization: `Bearer ${jeton}` };
}

async function ouvrirUneSeance(
  request: APIRequestContext,
  jeton: string,
  corps: Readonly<Record<string, unknown>> = {},
): Promise<Seance> {
  const reponse = await request.post(`${URL_API}/formations/sessions`, {
    headers: entetesDuFormateur(jeton),
    data: { courseSlug: SLUG_B2, ...corps },
  });
  expect(reponse.status(), await reponse.text()).toBe(201);
  return (await reponse.json()) as Seance;
}

async function demarrerLaSeance(
  request: APIRequestContext,
  jeton: string,
  sessionId: string,
): Promise<void> {
  const reponse = await request.post(`${URL_API}/formations/sessions/${sessionId}/start`, {
    headers: entetesDuFormateur(jeton),
  });
  expect(reponse.status(), await reponse.text()).toBe(204);
}

export function piloterLaSeance(
  request: APIRequestContext,
  jeton: string,
  sessionId: string,
  commande: Readonly<Record<string, unknown>>,
): Promise<APIResponse> {
  return request.patch(`${URL_API}/formations/sessions/${sessionId}/control`, {
    headers: entetesDuFormateur(jeton),
    data: commande,
  });
}

export async function servirLEcran(
  request: APIRequestContext,
  jeton: string,
  sessionId: string,
  ecran: number,
): Promise<void> {
  const reponse = await piloterLaSeance(request, jeton, sessionId, { ecran });
  expect(reponse.status(), await reponse.text()).toBe(204);
}

async function objetRenvoye(
  reponse: import('@playwright/test').APIResponse,
): Promise<Record<string, unknown>> {
  expect(reponse.status(), await reponse.text()).toBe(200);
  return (await reponse.json()) as Record<string, unknown>;
}

export async function lireLesResultats(
  request: APIRequestContext,
  jeton: string,
  sessionId: string,
): Promise<Record<string, unknown>> {
  return objetRenvoye(
    await request.get(`${URL_API}/formations/sessions/${sessionId}/results`, {
      headers: entetesDuFormateur(jeton),
    }),
  );
}

export async function agirSurLePoste(
  request: APIRequestContext,
  jeton: string,
  cible: { readonly seance: Seance; readonly poste: Poste },
  action: 'eviction' | 'readmission',
): Promise<number> {
  const adresse = `${URL_API}/formations/sessions/${cible.seance.sessionId}/participants/${cible.poste.participantId}`;
  const options = { headers: entetesDuFormateur(jeton) };
  const reponse =
    action === 'eviction'
      ? await request.delete(adresse, options)
      : await request.post(`${adresse}/readmission`, { ...options, data: {} });
  return reponse.status();
}

export function demanderUnePlace(
  request: APIRequestContext,
  seance: Seance,
  identite: Identite,
): Promise<APIResponse> {
  return request.post(`${URL_API}/formations/sessions/${seance.code}/join`, { data: identite });
}

export async function rejoindreLaSeance(
  request: APIRequestContext,
  seance: Seance,
  identite: Identite,
): Promise<Poste> {
  const reponse = await demanderUnePlace(request, seance, identite);
  expect(reponse.status(), await reponse.text()).toBe(201);
  const { participantId, jeton } = (await reponse.json()) as {
    participantId: string;
    jeton: string;
  };
  return { participantId, jeton, identite };
}

export function inscrireUnPoste(
  request: APIRequestContext,
  seance: Seance,
  rang: number,
): Promise<Poste> {
  return rejoindreLaSeance(request, seance, identiteDuPoste(rang));
}

export function repondreDepuisLePoste(
  request: APIRequestContext,
  seance: Seance,
  poste: Poste,
  reponse: { readonly questionId: string; readonly valeur: string | number },
): Promise<import('@playwright/test').APIResponse> {
  return request.post(`${URL_API}/formations/sessions/${seance.sessionId}/answers`, {
    headers: { [EN_TETE_JETON]: poste.jeton },
    data: { ...reponse, dureeMs: 900 },
  });
}

export function envoyerUneReponseLibre(
  request: APIRequestContext,
  seance: Seance,
  poste: Poste,
  ecran: EcranDuCours,
  texte = 'Unité, période et source à vérifier.',
): Promise<APIResponse> {
  return request.post(`${URL_API}/formations/sessions/${seance.sessionId}/free-responses`, {
    headers: { [EN_TETE_JETON]: poste.jeton },
    data: {
      screenId: ecran.id,
      activityId: ecran.activiteId,
      response: texte,
      dureeMs: 4000,
    },
  });
}

export async function lireMonEtat(
  request: APIRequestContext,
  seance: Seance,
  poste: Poste,
): Promise<Record<string, unknown>> {
  return objetRenvoye(await lireDepuisLePoste(request, seance, poste, 'moi'));
}

export function lireDepuisLePoste(
  request: APIRequestContext,
  seance: Seance,
  poste: Poste,
  ressource: 'sujet' | 'moi' | 'rappels',
): Promise<import('@playwright/test').APIResponse> {
  return request.get(`${URL_API}/formations/sessions/${seance.sessionId}/${ressource}`, {
    headers: { [EN_TETE_JETON]: poste.jeton },
  });
}

export function lireLeSujet(
  request: APIRequestContext,
  seance: Seance,
  poste: Poste,
): Promise<import('@playwright/test').APIResponse> {
  return lireDepuisLePoste(request, seance, poste, 'sujet');
}

interface QuestionDuSujet {
  readonly id: string;
  readonly options?: readonly { readonly id: string }[];
}

interface EcranDuSujet {
  readonly id: string;
  readonly type: string;
  readonly donnees: {
    readonly question?: QuestionDuSujet;
    readonly questionJumelle?: QuestionDuSujet;
    readonly questions?: readonly {
      readonly donnees: { readonly question?: QuestionDuSujet };
    }[];
    readonly recit?: {
      readonly presentation?: {
        readonly renderer: string;
        readonly props: { readonly promptData?: { readonly id: string } };
      };
    };
    readonly cas?: { readonly questionsLibres?: readonly { readonly id: string }[] };
  };
}

function questionsDeLEcran(ecran: EcranDuSujet): readonly QuestionDuSujet[] {
  const imbriquees = (ecran.donnees.questions ?? []).flatMap((entree) =>
    entree.donnees.question === undefined ? [] : [entree.donnees.question],
  );
  const directe = ecran.donnees.question;
  return directe === undefined ? imbriquees : [directe, ...imbriquees];
}

function questionDuCours(question: QuestionDuSujet): QuestionDuCours {
  return {
    activiteId: question.id,
    options: (question.options ?? []).map((option) => option.id),
  };
}

const VALEUR_NUMERIQUE_DU_BANC = 0;

const ECRANS_REPONDUS_PAR_L_API = new Set(['fp-vote', 'questionnaire']);

function reponseDuCours(
  rang: number,
  ecran: EcranDuSujet,
  question: QuestionDuSujet,
): ReponseDuCours {
  return {
    rang,
    id: ecran.id,
    questionId: question.id,
    valeur: question.options?.[0]?.id ?? VALEUR_NUMERIQUE_DU_BANC,
  };
}

export function autreReponseQue(releve: ReleveDuCours, questionId: string): ReponseDuCours {
  const autre = releve.reponses.find((reponse) => reponse.questionId !== questionId);
  expect(autre, `aucune autre question que ${questionId} à répondre`).toBeDefined();
  return autre as ReponseDuCours;
}

export function reponseApres(releve: ReleveDuCours, rang: number): ReponseDuCours {
  const suivante = releve.reponses.find((reponse) => reponse.rang > rang);
  expect(suivante, `aucune question à répondre après l’écran ${rang}`).toBeDefined();
  return suivante as ReponseDuCours;
}

function seVoteDUnClic(ecran: EcranDuSujet, question: QuestionDuSujet): boolean {
  return (
    ecran.type === 'fp-vote' ||
    (ecran.type === 'questionnaire' && question === questionsDeLEcran(ecran)[0])
  );
}

function reponseLibre(
  rang: number,
  ecran: EcranDuSujet,
  activiteId: string,
  nature: NatureLibre,
): ReponseLibreDuCours {
  return { rang, id: ecran.id, activiteId, options: [], jumelle: null, nature };
}

function questionsLibresDuCas(rang: number, ecran: EcranDuSujet): ReponseLibreDuCours[] {
  if (ecran.type !== 'fp-pro') return [];
  return (ecran.donnees.cas?.questionsLibres ?? []).map((libre) =>
    reponseLibre(rang, ecran, libre.id, 'fp-pro'),
  );
}

function questionAOptions(
  rang: number,
  ecran: EcranDuSujet,
  question: QuestionDuSujet,
): EcranDuCours | null {
  const posee = questionDuCours(question);
  if (posee.options.length === 0) return null;
  const jumelle = ecran.donnees.questionJumelle;
  return {
    rang,
    id: ecran.id,
    ...posee,
    jumelle:
      jumelle === undefined || question !== ecran.donnees.question
        ? null
        : questionDuCours(jumelle),
  };
}

function classer(ecrans: readonly EcranDuSujet[]): ReleveDuCours {
  const questions: EcranDuCours[] = [];
  const votes: EcranDuCours[] = [];
  const votesJumeles: EcranDuCours[] = [];
  const reponses: ReponseDuCours[] = [];
  const reponsesLibres: ReponseLibreDuCours[] = [];
  const recitsSansActivite: EcranRepere[] = [];
  const rappelsEspaces: EcranRepere[] = [];
  ecrans.forEach((ecran, rang) => {
    if (ecran.type === 'fp-spaced') rappelsEspaces.push({ rang, id: ecran.id });
    for (const question of questionsDeLEcran(ecran)) {
      if (ECRANS_REPONDUS_PAR_L_API.has(ecran.type)) {
        reponses.push(reponseDuCours(rang, ecran, question));
      }
      const trouvee = questionAOptions(rang, ecran, question);
      if (trouvee === null) continue;
      questions.push(trouvee);
      if (seVoteDUnClic(ecran, question)) {
        (trouvee.jumelle === null ? votes : votesJumeles).push(trouvee);
      }
    }
    const presentation = ecran.donnees.recit?.presentation;
    const invite = presentation?.props.promptData;
    if (presentation?.renderer === 'reflection' && invite !== undefined) {
      reponsesLibres.push(reponseLibre(rang, ecran, invite.id, 'reflection'));
    } else if (ecran.type === 'fp-story' && questionsDeLEcran(ecran).length === 0) {
      recitsSansActivite.push({ rang, id: ecran.id });
    }
    reponsesLibres.push(...questionsLibresDuCas(rang, ecran));
  });
  return {
    total: ecrans.length,
    ecrans: ecrans.map((ecran) => ecran.id),
    questions,
    votes,
    votesJumeles,
    reponses,
    reponsesLibres,
    rappelsEspaces,
    recitsSansActivite,
  };
}

async function relever(request: APIRequestContext): Promise<ReleveDuCours> {
  const catalogue = await request.get(`${URL_API}/formations/catalogue/${SLUG_B2}`);
  expect(catalogue.status(), await catalogue.text()).toBe(200);
  const { ecrans } = (await catalogue.json()) as { ecrans: readonly unknown[] };

  const jeton = await jetonDuFormateur(request);
  const seance = await ouvrirUneSeance(request, jeton);
  await demarrerLaSeance(request, jeton, seance.sessionId);
  await servirLEcran(request, jeton, seance.sessionId, ecrans.length - 1);
  const poste = await inscrireUnPoste(request, seance, RANG_DU_RELEVE);

  const reponse = await lireLeSujet(request, seance, poste);
  expect(reponse.status(), await reponse.text()).toBe(200);
  const sujet = (await reponse.json()) as { ecrans: readonly EcranDuSujet[] };
  const releve = classer(sujet.ecrans);
  expect(releve.total).toBe(ecrans.length);
  expect(
    releve.votes.length + releve.votesJumeles.length,
    'aucun écran à voter d’un clic dans la version publiée',
  ).toBeGreaterThan(0);
  expect(
    releve.reponses.length,
    'moins de deux questions à répondre dans la version publiée',
  ).toBeGreaterThan(1);
  expect(
    releve.reponsesLibres.length,
    'aucune réponse libre dans la version publiée',
  ).toBeGreaterThan(0);
  return releve;
}

let releveDuCours: Promise<ReleveDuCours> | null = null;

export function coursReleve(request: APIRequestContext): Promise<ReleveDuCours> {
  releveDuCours ??= relever(request);
  return releveDuCours;
}

export function premierVote(releve: ReleveDuCours): EcranDuCours {
  return releve.votes.at(0) ?? releve.votesJumeles[0];
}

export async function posteDansSonNavigateur(
  browser: import('@playwright/test').Browser,
  seance: Seance,
  rang: number,
): Promise<Page> {
  const contexte = await browser.newContext({ baseURL: URL_FRONT, locale: 'fr-FR' });
  const page = await contexte.newPage();
  await rejoindreDansLeNavigateur(page, seance, identiteDuPoste(rang));
  return page;
}

export function optionsDuPoste(page: Page): import('@playwright/test').Locator {
  return page.locator('[data-testid="slide-activity-host"] [data-testid="option"]');
}

export function verdictDuPoste(page: Page): import('@playwright/test').Locator {
  return page.locator('[data-testid="slide-activity-host"] [data-testid="verdict"]');
}

export async function voterDepuisLePoste(page: Page, vote: EcranDuCours): Promise<void> {
  const envoi = page.waitForResponse(
    (reponse) => reponse.url().endsWith('/answers') && reponse.request().method() === 'POST',
  );
  await optionsDuPoste(page).first().click();
  expect((await envoi).status()).toBe(201);
  if (vote.jumelle === null) {
    await expect(verdictDuPoste(page)).toHaveAttribute('data-etat', /confirme|a-revoir/);
    return;
  }
  await expect(
    page.locator('[data-testid="slide-activity-host"] [data-testid="retour"]'),
  ).not.toBeEmpty();
  await expect(verdictDuPoste(page)).toHaveCount(0);
}

export function phaseDuPoste(page: Page): import('@playwright/test').Locator {
  return page.locator('[data-testid="slide-activity-host"] fp-vote .fp-carte[data-phase]');
}

let cookiesDuFormateur: readonly Cookie[] = [];

function garderLaConnexion(page: Page): void {
  const contexte = page.context();
  contexte.on('response', (reponse) => {
    if (/\/auth\/(login|refresh)$/.test(reponse.url()) && reponse.ok()) {
      void contexte.cookies().then((cookies) => {
        cookiesDuFormateur = cookies;
      });
    }
  });
}

async function connecterLeFormateur(page: Page): Promise<void> {
  garderLaConnexion(page);
  if (cookiesDuFormateur.length > 0) {
    await page.context().addCookies([...cookiesDuFormateur]);
    return;
  }
  await page.goto('/fr/login');
  await page.locator('#auth-trigger-log-in').click();
  await page.locator('#auth-tab-log-in #login-email').fill(IDENTIFIANTS_FORMATEUR.email);
  await page.locator('#auth-tab-log-in #login-password').fill(IDENTIFIANTS_FORMATEUR.motDePasse);
  await page.locator('#auth-tab-log-in button[type="submit"]').click();
  await expect(page).toHaveURL(/\/(fr\/)?$/);
}

export async function ouvrirLeLivret(page: Page): Promise<void> {
  await connecterLeFormateur(page);
  await page.goto(`/fr/cours/presenter/${SLUG_B2}/livret`);
}

export async function ouvrirLePupitre(page: Page, slug = SLUG_B2): Promise<Seance> {
  await connecterLeFormateur(page);
  await page.goto(`/fr/cours/presenter/${slug}`);
  await expect(page.getByTestId('bandeau-cookies-compris')).toBeHidden();
  await expect(page.getByTestId('presentateur-code')).toHaveText(/^\d{4}$/);
  const code = ((await page.getByTestId('presentateur-code').textContent()) ?? '').trim();
  await expect(page).toHaveURL(/seance=/);
  const sessionId = new URL(page.url()).searchParams.get('seance') ?? '';
  return { sessionId, code };
}

export function surLEcran(page: Page, ecran: number, total: number, delai?: number): Promise<void> {
  return expect(page.getByTestId('etudiant-progression')).toHaveText(`${ecran + 1} / ${total}`, {
    timeout: delai,
  });
}

export async function avancerLePupitre(
  pupitre: Page,
  depuis: number,
  jusqua: number,
  total: number,
): Promise<void> {
  for (let ecran = depuis; ecran < jusqua; ecran += 1) {
    await pupitre.getByTestId('presentateur-suivant').click();
  }
  await expect(pupitre.getByTestId('presentateur-ecran')).toHaveText(`${jusqua + 1} / ${total}`);
}

export async function cloturerDepuisLePupitre(
  pupitre: Page,
  seance: Seance,
  postes: readonly Page[],
): Promise<void> {
  await pupitre.getByTestId('presentateur-cloturer').click();
  await pupitre.getByTestId('presentateur-cloture-confirmer').click();
  await expect(pupitre).toHaveURL(new RegExp(`/cours/seance/${seance.sessionId}/synthese$`));
  await Promise.all(postes.map((poste) => expect(poste.getByTestId('etudiant-fin')).toBeVisible()));
}

export async function rejoindreDansLeNavigateur(
  page: Page,
  seance: Seance,
  identite: Identite,
): Promise<Poste> {
  await page.goto('/fr/cours/rejoindre');
  await page.getByLabel('Code de la séance').fill(seance.code);
  await page.getByLabel('Prénom').fill(identite.prenom);
  await page.getByLabel('Nom', { exact: true }).fill(identite.nom);
  await page.getByLabel('Adresse e-mail').fill(identite.email);
  const inscription = page.waitForResponse(
    (reponse) => reponse.url().endsWith('/join') && reponse.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Entrer dans la séance' }).click();
  const { participantId, jeton } = (await (await inscription).json()) as {
    participantId: string;
    jeton: string;
  };
  await expect(page.getByTestId('etudiant-seance')).toBeVisible();
  return { participantId, jeton, identite };
}

export interface SeanceOuverte {
  readonly seance: Seance;
  readonly jeton: string;
}

export async function seanceDemarreeSurLEcran(
  request: APIRequestContext,
  ecran: number,
  corps: Readonly<Record<string, unknown>> = {},
): Promise<SeanceOuverte> {
  const seance = await ouvrirUneSeance(request, await jetonDuFormateur(request), corps);
  const jeton = await jetonDuFormateur(request);
  await demarrerLaSeance(request, jeton, seance.sessionId);
  await servirLEcran(request, jeton, seance.sessionId, ecran);
  return { seance, jeton };
}

export async function seanceLimiteeSurLePremierVote(
  request: APIRequestContext,
  capacite: number,
): Promise<SeanceOuverte & { readonly releve: ReleveDuCours; readonly vote: EcranDuCours }> {
  const releve = await coursReleve(request);
  const vote = premierVote(releve);
  const ouverte = await seanceDemarreeSurLEcran(request, vote.rang, { capacite });
  return { ...ouverte, releve, vote };
}

const partagees = new Map<string, Promise<SeanceOuverte>>();

export function seancePartagee(
  cle: string,
  fabriquer: () => Promise<SeanceOuverte>,
): Promise<SeanceOuverte> {
  const connue = partagees.get(cle);
  if (connue !== undefined) return connue;
  const ouverte = fabriquer();
  partagees.set(cle, ouverte);
  return ouverte;
}
