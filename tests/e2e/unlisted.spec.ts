// A post with `unlisted: true` gets a page but must not show up in any listing, the search index,
// the status line's counts or search engines. The fixture is tests/fixtures/public/Hidden note.md.
import { expect, test } from '@playwright/test';

const URL = '/blog/k7q2-hidden/';

test('the unlisted post builds, keeps raw HTML and is noindex', async ({ page }) => {
  const response = await page.goto(URL);
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('Hidden note');
  await expect(page.locator('.page-body [data-raw-html]')).toHaveText('raw');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('listed posts are not noindex', async ({ page }) => {
  await page.goto('/blog/welcome-to-rampart/');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('the unlisted post is missing from home, posts, search and the counts', async ({ page, request }) => {
  for (const path of ['/', '/blogs/']) {
    await page.goto(path);
    await expect(page.locator(`a[href="${URL}"]`), `${path} links to the unlisted post`).toHaveCount(0);
    await expect(page.locator('body'), `${path} shows the unlisted post's tag`).not.toContainText('hidden-only');
  }

  const entries: { url: string }[] = await (await request.get('/search.json')).json();
  expect(entries.map((entry) => entry.url)).not.toContain(URL);

  await page.goto('/blogs/');
  const listed = await page.locator('.post-row').count();
  await expect(page.locator('[data-site-status]')).toContainText(`${listed} post`);
  expect(entries).toHaveLength(listed);
});
