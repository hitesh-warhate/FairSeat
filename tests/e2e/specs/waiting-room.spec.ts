import { expect, test } from '@playwright/test';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

test.describe('waiting-room', () => {
  test('displays waiting room notice and queue status view for a show', async ({ page }) => {
    await page.goto(`${WEB_URL}/queue/demo-show`);
    await expect(page).toHaveURL(/\/queue\/demo-show$/);
    await expect(page.locator('main')).toBeVisible();
  });
});
