import { expect, test } from '@playwright/test';
import { ouvrirLEtape } from '../formations/etapes/ouvrir-l-etape';

test.describe('Formations à lire', () => {
  test('/formations/audit-seo-diy : CTA vers le contact cliquable', async ({ page }) => {
    await page.goto('/formations/audit-seo-diy');
    const etapes = page.locator('[data-etape]');
    await expect(etapes.first()).toBeAttached();
    await ouvrirLEtape(page, await etapes.count());
    const cta = page.getByRole('link', { name: 'Me décrire votre tâche' });
    await cta.scrollIntoViewIfNeeded();
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute('href', '/contact');
  });
});
