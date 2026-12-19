import { expect, test } from '@playwright/test';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

test.describe('booking-journey', () => {
  test('navigates from home discovery to events listing', async ({ page }) => {
    await page.goto(WEB_URL);
    await expect(page).toHaveTitle(/FairSeat/i);
    await page.goto(`${WEB_URL}/events`);
    await expect(page).toHaveURL(/\/events$/);
    await expect(page.locator('main')).toBeVisible();
  });
});
