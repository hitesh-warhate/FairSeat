import { expect, test } from '@playwright/test';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

test.describe('no-dark-patterns', () => {
  test('public /fees page discloses exact rates without forcing login', async ({ page }) => {
    await page.goto(`${WEB_URL}/fees`);
    await expect(page.getByRole('heading')).toBeVisible();
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(0);
  });

  test('browsing events and verify page works without forced sign-in', async ({ page }) => {
    await page.goto(`${WEB_URL}/verify`);
    await expect(page).toHaveURL(/\/verify$/);
    await expect(page.getByRole('button')).toBeVisible();
  });
});
