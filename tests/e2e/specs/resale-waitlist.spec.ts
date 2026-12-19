import { expect, test } from '@playwright/test';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

test.describe('resale-waitlist', () => {
  test('renders waitlist management page', async ({ page }) => {
    await page.goto(`${WEB_URL}/waitlist`);
    await expect(page).toHaveURL(/\/waitlist$/);
    await expect(page.locator('main')).toBeVisible();
  });
});
