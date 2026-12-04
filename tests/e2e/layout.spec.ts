// Every page should share the same frame: same fonts, and the header, eyebrow and title
// in exactly the same place. A page that drifts from the template fails here.
import { expect, test, type Page } from '@playwright/test';

const TOLERANCE = 0.5; // px

async function pages(page: Page) {
  await page.goto('/blogs/');
  const post = await page.locator('.post-row').first().getAttribute('href');
  expect(post, 'fixture posts should be listed').toBeTruthy();
  return { home: '/', posts: '/blogs/', post: post as string, design: '/design/' };
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

function measure(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top + window.scrollY };
    };
    return {
      wordmark: box('.wordmark'),
      nav: box('.site-nav'),
      header: box('[data-page-header]'),
      eyebrow: box('[data-eyebrow]'),
      title: box('[data-page-title]')
    };
  });
}

test('every page uses the page template', async ({ page }) => {
  for (const [name, path] of Object.entries(await pages(page))) {
    await open(page, path);
    await expect(page.locator('[data-page-header]'), `${name}: one page header`).toHaveCount(1);
    await expect(page.locator('h1'), `${name}: one h1`).toHaveCount(1);
    await expect(page.locator('.page-body'), `${name}: page body`).toHaveCount(1);
  }
});

test('fonts load on every page', async ({ page }) => {
  for (const [name, path] of Object.entries(await pages(page))) {
    await open(page, path);
    const loaded = await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replace(/["']/g, '')));
    expect(loaded, `${name}: Manrope loaded`).toContain('Manrope');
    expect(loaded, `${name}: DM Mono loaded`).toContain('DM Mono');
  }
});

test('header, eyebrow and title line up across pages', async ({ page }) => {
  const paths = await pages(page);
  await open(page, paths.home);
  const reference = await measure(page);
  for (const [name, path] of Object.entries(paths)) {
    await open(page, path);
    const current = await measure(page);
    for (const [part, at] of Object.entries(current)) {
      const want = reference[part as keyof typeof reference];
      expect(at, `${name}: ${part} present`).not.toBeNull();
      expect(Math.abs(at!.x - want!.x), `${name}: ${part} x (${at!.x} vs home ${want!.x})`).toBeLessThanOrEqual(TOLERANCE);
      expect(Math.abs(at!.y - want!.y), `${name}: ${part} y (${at!.y} vs home ${want!.y})`).toBeLessThanOrEqual(TOLERANCE);
    }
  }
});

test('home and posts share the same eyebrow and status line', async ({ page }) => {
  const read = async (path: string) => {
    await open(page, path);
    return { eyebrow: await page.locator('[data-eyebrow]').innerText(), status: await page.locator('[data-page-header] .status').innerText() };
  };
  const { home, posts } = await pages(page);
  const homeText = await read(home);
  expect(homeText.status, 'status line shows the post count').toMatch(/\d+ posts?/);
  expect(await read(posts)).toEqual(homeText);
});

test('screenshots for review', async ({ page }, testInfo) => {
  for (const [name, path] of Object.entries(await pages(page))) {
    await open(page, path);
    const shot = await page.screenshot({ fullPage: true, path: `/out/screens/${testInfo.project.name}-${name}.png` });
    await testInfo.attach(`${testInfo.project.name}-${name}`, { body: shot, contentType: 'image/png' });
  }
});

test('the private design page is kept out of search engines', async ({ page }) => {
  await open(page, '/design/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});
