import { expect, test, type Page, type Route } from '@playwright/test';
import {
  zAuditConfirmeResponseDto,
  zAuditRequestResponseDto,
  zAuditSummaryResponseDto,
} from '../../../contrat/zod.gen';
import {
  buildAuditCompletedEvent,
  buildAuditCreateResponse,
  buildAuditProgressEvent,
  buildAuditSummaryResponse,
  buildAuditTimeoutEvent,
} from '../../../src/testing/factories/audit-request.factory';
import type { AuditStreamEvent } from '../../../src/app/core/models/audit-request.model';
import {
  intercepterApi,
  servirEvenements,
  servirJson,
  servirRefus,
  servirSansContenu,
} from '../../fixtures';
import { enLecture, ouvrirSurSonFormulaire } from './lecture';

interface Serveur {
  readonly envois: unknown[];
  readonly jetons: (string | null)[];
}

const TERMINE = buildAuditCompletedEvent({
  summaryText: 'Votre site se lit vite, mais il ne fait pas appeler.',
  pillarScores: { seo: 72, performance: 88 },
});

async function ouvrirLeDiagnostic(
  page: Page,
  {
    chemin = '/growth-audit',
    flux = [TERMINE],
    jetonRefuse = false,
  }: {
    readonly chemin?: string;
    readonly flux?: readonly AuditStreamEvent[];
    readonly jetonRefuse?: boolean;
  } = {},
): Promise<Serveur> {
  const serveur: Serveur = { envois: [], jetons: [] };
  let fluxServi = false;
  const confirmer = async (route: Route): Promise<void> => {
    serveur.jetons.push(new URL(route.request().url()).searchParams.get('token'));
    if (jetonRefuse) await servirRefus(route, 404, { message: 'inconnu' });
    else await servirJson(route, zAuditConfirmeResponseDto, { auditId: 'audit-1' });
  };
  await intercepterApi(page, async (route, adresse) => {
    if (adresse.endsWith('/audits')) {
      serveur.envois.push(route.request().postDataJSON());
      await servirJson(route, zAuditRequestResponseDto, buildAuditCreateResponse(), 201);
    } else if (adresse.endsWith('/audits/confirmation')) await confirmer(route);
    else if (adresse.endsWith('/stream')) {
      if (fluxServi) return;
      fluxServi = true;
      await servirEvenements(
        route,
        flux.map(({ event, data }) => [event, data]),
      );
    } else if (adresse.endsWith('/summary')) {
      await servirJson(route, zAuditSummaryResponseDto, buildAuditSummaryResponse());
    } else await servirSansContenu(route);
  });
  await ouvrirSurSonFormulaire(page, chemin, '#websiteName');
  return serveur;
}

const demander = async (page: Page, consentement = true): Promise<void> => {
  await page.locator('#websiteName').fill('https://exemple.fr');
  await page.locator('main form input[type="email"]').fill('camille@exemple.fr');
  if (consentement) await page.locator('#rgpdConsent').check();
  await page.locator('main form button[type="submit"]').click();
};

test.describe('DIA-1 · le diagnostic garde sa demande, sa progression et son rapport', () => {
  test('DIA-1 · une demande complète part une fois et rend ses notes sur 100', async ({ page }) => {
    const { envois } = await ouvrirLeDiagnostic(page);
    await demander(page);

    await expect(
      page.getByRole('status').filter({ hasText: 'L’analyse est lancée' }),
    ).toBeVisible();
    await expect(page.getByTestId('resume-du-diagnostic')).toContainText(
      'Votre site se lit vite, mais il ne fait pas appeler.',
    );
    await expect(page.getByTestId('resume-du-diagnostic')).toContainText('72/100');
    expect(envois).toHaveLength(1);
    expect(envois[0]).toMatchObject({
      websiteName: 'https://exemple.fr',
      contactMethod: 'EMAIL',
      contactValue: 'camille@exemple.fr',
    });
  });

  test('DIA-1 · en cours, le pourcentage se lit', async ({ page }) => {
    await ouvrirLeDiagnostic(page, { flux: [buildAuditProgressEvent({ progress: 40 })] });
    await demander(page);

    await expect(enLecture(page).getByText('40%')).toBeVisible();
  });

  test('DIA-1 · connexion perdue : un message remplace la progression', async ({ page }) => {
    await ouvrirLeDiagnostic(page, {
      flux: [buildAuditProgressEvent({ progress: 40 }), buildAuditTimeoutEvent()],
    });
    await demander(page);

    await expect(page.getByRole('alert')).toContainText(
      'Connexion interrompue pendant le diagnostic.',
    );
    await expect(page.getByText('Progression du diagnostic')).toHaveCount(0);
  });

  test('DIA-1 · le jeton du lien est confirmé puis quitte l’adresse', async ({ page }) => {
    const { jetons } = await ouvrirLeDiagnostic(page, { chemin: '/growth-audit?token=jeton-1' });

    await expect(page.getByText('Adresse confirmée')).toBeVisible();
    await expect(page).toHaveURL(/\/growth-audit$/);
    expect(jetons).toEqual(['jeton-1']);
  });

  test('DIA-1 · un jeton périmé le dit', async ({ page }) => {
    await ouvrirLeDiagnostic(page, {
      chemin: '/growth-audit?token=perime',
      jetonRefuse: true,
    });

    await expect(page.getByRole('alert')).toHaveText(
      /Ce lien de confirmation est invalide ou a expiré\s: refaites la demande de diagnostic\./,
    );
  });

  test('DIA-1 · sans consentement, rien ne part', async ({ page }) => {
    const { envois } = await ouvrirLeDiagnostic(page);
    await demander(page, false);

    await expect(page.getByRole('alert')).toContainText('Votre consentement est obligatoire');
    expect(envois).toEqual([]);
  });

  test('DIA-1 · sept points, trois étapes, cinq questions', async ({ page }) => {
    await ouvrirLeDiagnostic(page);

    await expect(enLecture(page).getByTestId('points-du-diagnostic').locator('li')).toHaveCount(7);
    await expect(
      enLecture(page).getByTestId('etapes-du-diagnostic').locator('[data-phrase]'),
    ).toHaveCount(3);
    await expect(enLecture(page).locator('app-asili-faq details')).toHaveCount(5);
  });
});
