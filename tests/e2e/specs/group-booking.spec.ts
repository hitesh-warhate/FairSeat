import { expect, test } from '@playwright/test';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

test.describe('group-booking', () => {
  test('renders group split-payment route', async ({ page }) => {
    await page.goto(`${WEB_URL}/groups/demo-group`);
    await expect(page).toHaveURL(/\/groups\/demo-group$/);
    await expect(page.locator('main')).toBeVisible();
  });
});
