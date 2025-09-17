import { test, expect } from '@playwright/test';

test('homepage has expected title', async ({ page }) => {
  const url = process.env.PW_BASE_URL || 'https://example.com';
  await page.goto(url);
  await expect(page).toHaveTitle(/Example Domain|.*Fig/);
});


