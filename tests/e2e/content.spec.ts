// Posts must keep the Markdown features the vault relies on: GFM, smart quotes, callouts and
// github-dark code highlighting. The build passes even when one of these silently drops out.
import { expect, test } from '@playwright/test';

test('GFM tables, task lists, strikethrough and smart quotes render', async ({ page }) => {
  await page.goto('/blog/second-note/');
  await expect(page.locator('.page-body table th')).toHaveText(['Column A', 'Column B']);
  await expect(page.locator('.page-body input[type="checkbox"]')).toHaveCount(2);
  await expect(page.locator('.page-body del')).toHaveText('struck');
  await expect(page.locator('.page-body')).toContainText('It’s');
});

test('callouts and highlighted code render', async ({ page }) => {
  await page.goto('/blog/welcome-to-rampart/');
  await expect(page.locator('.page-body .callout')).toHaveCount(3);
  await expect(page.locator('.page-body details.callout > summary.callout-title')).toHaveCount(1);
  const code = page.locator('.page-body pre.astro-code');
  await expect(code).toHaveCount(1);
  await expect(code).toHaveClass(/github-dark/);
});
