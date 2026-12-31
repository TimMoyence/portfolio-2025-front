import { expect, test, type Locator, type Page } from '@playwright/test';
import { sansContenu } from '../vitrine/ouvrir';

const fondUneFoisPose = async (bouton: Element): Promise<string> => {
  await new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite)));
  await Promise.all(bouton.getAnimations().map(({ finished }) => finished));
  return getComputedStyle(bouton).backgroundColor;
};

const poserLaSouris = async (page: Page, bouton: Locator): Promise<void> => {
  await bouton.scrollIntoViewIfNeeded();
  const { x, y } = await bouton.evaluate((element) => {
    const cadre = element.getBoundingClientRect();
    return { x: cadre.x + cadre.width / 2, y: cadre.y + cadre.height / 2 };
  });
  await page.mouse.move(x, y);
};

test('FOR-8 · un bouton éteint ne réagit pas au survol, un bouton allumé si', async ({ page }) => {
  await sansContenu(page);
  await page.goto('/formations/automatiser-avec-ia#etape-5');
  const bouton = page.getByRole('button', { name: 'Faire corriger ma réponse' });

  await expect(bouton).toBeDisabled();
  const auRepos = await bouton.evaluate(fondUneFoisPose);
  await poserLaSouris(page, bouton);
  expect(await bouton.evaluate(fondUneFoisPose)).toBe(auRepos);

  await page.locator('#atelier-reponse').fill('une réponse assez longue '.repeat(3));
  await expect(bouton).toBeEnabled();
  await poserLaSouris(page, bouton);
  expect(await bouton.evaluate(fondUneFoisPose)).not.toBe(auRepos);
});
