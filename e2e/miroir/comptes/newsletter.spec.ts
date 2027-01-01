import { expect, test, type Page } from '@playwright/test';
import {
  zConfirmationNewsletterResponseDto,
  zDesabonnementNewsletterResponseDto,
} from '../../../contrat/zod.gen';
import { intercepterApi, servirJson, servirRefus, servirSansContenu } from '../../fixtures';
import { ORDINATEUR, TELEPHONE } from '../../vitrine/ouvrir';
import { JETON, exigerLeNouvelHabillage } from './habillage';

const CONFIRMATION = {
  chemin: '/newsletter/confirm',
  bouton: 'Confirmer mon abonnement',
  succes: 'Votre abonnement est confirmé.',
};
const DESABONNEMENT = {
  chemin: '/newsletter/unsubscribe',
  bouton: 'Me désabonner',
  succes: 'Vous êtes désabonné.',
};

const suivreLeLien = async (page: Page, chemin: string, refus = false): Promise<string[]> => {
  const envois: string[] = [];
  await intercepterApi(page, (route, adresse, methode) => {
    const rang = adresse.indexOf('/newsletter/');
    if (rang < 0) return servirSansContenu(route);
    const jeton = new URL(route.request().url()).searchParams.get('token') ?? '';
    envois.push(`${methode} ${adresse.slice(rang)} ${jeton}`);
    if (refus) return servirRefus(route, 404, { title: 'Lien inconnu' });
    return adresse.endsWith('/confirm')
      ? servirJson(route, zConfirmationNewsletterResponseDto, { status: 'confirmed', locale: 'fr' })
      : servirJson(route, zDesabonnementNewsletterResponseDto, { status: 'unsubscribed' });
  });
  await page.goto(`${chemin}?token=${JETON}`);
  return envois;
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.describe('NEW-1 · les liens de la newsletter', () => {
  for (const taille of [TELEPHONE, ORDINATEUR]) {
    for (const { chemin, bouton, succes } of [CONFIRMATION, DESABONNEMENT]) {
      test(`NEW-1 · ${chemin} à ${taille.width} px : rien sans le bouton, puis « ${succes} »`, async ({
        page,
      }) => {
        await page.setViewportSize(taille);
        const envois = await suivreLeLien(page, chemin);
        const agir = page.getByRole('button', { name: bouton });
        await exigerLeNouvelHabillage(page, agir);
        expect(envois).toEqual([]);

        await agir.click();

        await expect(page.locator('main [role="status"]')).toHaveText(succes);
        expect(envois).toEqual([`POST ${chemin} ${JETON}`]);
        await expect(page).toHaveURL(`${chemin}?token=${JETON}`);
      });
    }
  }

  test('NEW-1 · un lien de confirmation expiré propose de se réabonner', async ({ page }) => {
    await suivreLeLien(page, CONFIRMATION.chemin, true);
    const agir = page.getByRole('button', { name: CONFIRMATION.bouton });
    await exigerLeNouvelHabillage(page, agir);
    await agir.click();

    await expect(page.locator('main [role="alert"]').first()).toContainText('a expiré');
    await expect(page.locator('main app-newsletter-form input[type="email"]')).toBeVisible();
  });
});
