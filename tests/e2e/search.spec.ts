// Header search: the dropdown, its keyboard handling, "View all", mobile, and agreement with the posts
// page filter (both use src/scripts/post-search.ts).
import { expect, test, type Page } from '@playwright/test';

const input = (page: Page) => page.locator('[data-hs-input]');
const panel = (page: Page) => page.locator('[data-hs-panel]');
const options = (page: Page) => page.locator('[data-hs-list] [role="option"]');

async function type(page: Page, query: string) {
  if (test.info().project.name === 'mobile') await page.locator('[data-hs-toggle]').click();
  else await input(page).click();
  await input(page).fill(query);
}

test('typing shows matching posts in a dropdown', async ({ page }) => {
  await page.goto('/');
  await type(page, 'welcome');
  await expect(panel(page)).toBeVisible();
  await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(options(page)).toHaveCount(1);
  await expect(options(page).first()).toContainText('Welcome to Rampart');
  await expect(options(page).first().locator('mark')).toHaveText(/welcome/i);
});

test('arrow keys and Enter open a result; Escape closes', async ({ page }) => {
  await page.goto('/');
  await type(page, 'sample');
  await expect(options(page)).not.toHaveCount(0);
  await input(page).press('Escape');
  await expect(panel(page)).toBeHidden();
  await input(page).fill('second');
  await input(page).press('ArrowDown');
  await expect(options(page).first()).toHaveAttribute('aria-selected', 'true');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', 'hs-option-0');
  await input(page).press('Enter');
  await expect(page).toHaveURL(/\/blog\/second-note\/$/);
});

test('no matches shows the empty line', async ({ page }) => {
  await page.goto('/blogs/');
  await type(page, 'zzzz-nothing');
  await expect(page.locator('[data-hs-empty]')).toBeVisible();
  await expect(page.locator('[data-hs-empty]')).toContainText('zzzz-nothing');
  await expect(page.locator('[data-hs-all]')).toBeHidden();
});

test('"View all" opens the posts page filtered the same way', async ({ page }) => {
  await page.goto('/');
  await type(page, 'sample');
  const all = page.locator('[data-hs-all]');
  await expect(all).toBeVisible();
  const total = Number((await all.innerText()).match(/\d+/)?.[0]);
  await all.click();
  await expect(page).toHaveURL(/\/blogs\/\?q=sample$/);
  await expect(page.locator('#post-search')).toHaveValue('sample');
  await expect(page.locator('.post-row:not([hidden])')).toHaveCount(total);
});

test('header search and posts filter agree on every query', async ({ page }) => {
  for (const query of ['sample', 'tables', 'rampart', 'note', 'pipeline', 'zzzz']) {
    await page.goto('/');
    await type(page, query);
    await expect(panel(page)).toBeVisible();
    const all = page.locator('[data-hs-all]');
    const header = (await all.isVisible()) ? Number((await all.innerText()).match(/\d+/)?.[0]) : 0;
    await page.goto(`/blogs/?q=${query}`);
    await expect(page.locator('.post-row:not([hidden])'), `"${query}"`).toHaveCount(header);
  }
});

test('"/" and Ctrl+K jump into the search', async ({ page }) => {
  await page.goto('/blogs/');
  await page.locator('body').press('/');
  await expect(input(page)).toBeFocused();
  await input(page).press('Escape');
  await input(page).press('Escape');
  await page.locator('body').press('Control+k');
  await expect(input(page)).toBeFocused();
});

test('mobile: the icon opens and closes the search bar', async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile', 'mobile layout only');
  await page.goto('/');
  await expect(input(page)).toBeHidden();
  await page.locator('[data-hs-toggle]').click();
  await expect(input(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
  await page.locator('[data-hs-toggle]').click();
  await expect(input(page)).toBeHidden();
});

test('screenshot of the dropdown for review', async ({ page }, testInfo) => {
  await page.goto('/');
  await type(page, 'sample');
  await expect(options(page)).not.toHaveCount(0);
  await input(page).press('ArrowDown');
  await page.screenshot({ path: `/out/screens/${testInfo.project.name}-search.png` });
});
