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

// The header is at least --page-head-height tall with the toolbar pinned to its bottom, so the rule and
// the toolbar sit on the same line on every page. If this fails, a page outgrew the token: raise it.
// Post pages are the exception: a long title or description grows the header, never shrinks it.
test('header rule and toolbar line up across pages', async ({ page }) => {
  const paths = await pages(page);
  const read = () => page.evaluate(() => {
    const header = document.querySelector('[data-page-header]')!.getBoundingClientRect();
    const toolbar = document.querySelector('[data-toolbar]')!;
    const box = toolbar.getBoundingClientRect();
    const shown = getComputedStyle(toolbar).display !== 'none';
    return { rule: header.bottom + window.scrollY, toolbar: shown ? { top: box.top + window.scrollY, bottom: box.bottom + window.scrollY, height: box.height } : null };
  });
  await open(page, paths.home);
  const home = await read();
  expect(home.toolbar, 'home has a toolbar').not.toBeNull();
  for (const [name, path] of Object.entries(paths)) {
    await open(page, path);
    const current = await read();
    if (name === 'post') {
      expect(current.rule, `post: header no shorter than home (${current.rule} vs ${home.rule})`).toBeGreaterThanOrEqual(home.rule - TOLERANCE);
      continue;
    }
    expect(Math.abs(current.rule - home.rule), `${name}: header rule y (${current.rule} vs home ${home.rule})`).toBeLessThanOrEqual(TOLERANCE);
    if (!current.toolbar) continue;
    expect(Math.abs(current.toolbar.bottom - home.toolbar!.bottom), `${name}: toolbar bottom (${current.toolbar.bottom} vs home ${home.toolbar!.bottom})`).toBeLessThanOrEqual(TOLERANCE);
    // One-row toolbars also share a top; a toolbar that wraps (posts on mobile) grows upwards.
    if (Math.abs(current.toolbar.height - home.toolbar!.height) <= TOLERANCE) {
      expect(Math.abs(current.toolbar.top - home.toolbar!.top), `${name}: toolbar top (${current.toolbar.top} vs home ${home.toolbar!.top})`).toBeLessThanOrEqual(TOLERANCE);
    }
  }
  await open(page, paths.posts);
  await expect(page.locator('[data-toolbar] #post-search'), 'posts search sits in the toolbar').toHaveCount(1);
});

// The status line is the toolbar's top row, so it sits at the same height on home and posts. When the
// posts controls wrap onto two lines (mobile) the toolbar grows upwards and the status rises with it.
test('status line sits in the toolbar, level across home and posts', async ({ page }) => {
  const paths = await pages(page);
  const read = () => page.evaluate(() => {
    const status = document.querySelector('[data-toolbar-status] .status')?.getBoundingClientRect();
    const controls = document.querySelector('[data-toolbar-controls]')!.getBoundingClientRect();
    return { status: status ? status.top + window.scrollY : null, controls: controls.height };
  });
  const found: Record<string, { status: number | null; controls: number }> = {};
  for (const [name, path] of Object.entries(paths)) {
    await open(page, path);
    found[name] = await read();
    expect(found[name].status, `${name}: status line is in the toolbar`).not.toBeNull();
  }
  const { home, posts } = found;
  if (Math.abs(home!.controls - posts!.controls) <= TOLERANCE) {
    expect(Math.abs(posts!.status! - home!.status!), `status y (posts ${posts!.status} vs home ${home!.status})`).toBeLessThanOrEqual(TOLERANCE);
  }
});

// PageLayout uses one description for the meta tag and the lede, so search results and link previews say
// what the page says.
test('meta description matches the visible lede', async ({ page }) => {
  for (const [name, path] of Object.entries(await pages(page))) {
    await open(page, path);
    const meta = await page.locator('meta[name="description"]').getAttribute('content');
    const lede = page.locator('[data-lede]');
    await expect(lede, `${name}: has a lede`).toHaveCount(1);
    expect(meta, `${name}: meta description`).toBe((await lede.innerText()).trim());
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

// The 404 is the one page without the page header: the code is centred on screen instead.
test('missing pages get the 404 page, centred in the site frame', async ({ page }, testInfo) => {
  await open(page, '/');
  const home = await measure(page);
  const response = await page.goto('/no-such-page/');
  expect(response?.status(), 'missing path returns 404').toBe(404);
  await page.evaluate(() => document.fonts.ready);

  const lost = await measure(page);
  for (const part of ['wordmark', 'nav'] as const) {
    expect(lost[part], `404: ${part} present`).not.toBeNull();
    expect(Math.abs(lost[part]!.x - home[part]!.x), `404: ${part} x`).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(lost[part]!.y - home[part]!.y), `404: ${part} y`).toBeLessThanOrEqual(TOLERANCE);
  }

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveAttribute('aria-label', /404/);
  await expect(page.locator('#missing-path')).toHaveText(/\/no-such-page\//);
  await expect(page.locator('[data-not-found] a.home-link')).toHaveAttribute('href', '/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

  // Centred across the viewport, and all of it on the first screen.
  const { title, viewport, actionsBottom } = await page.evaluate(() => {
    const r = document.querySelector('.glitch')!.getBoundingClientRect();
    return {
      title: { centre: r.left + r.width / 2 },
      viewport: { width: document.documentElement.clientWidth, height: window.innerHeight },
      actionsBottom: document.querySelector('[data-not-found] .actions')!.getBoundingClientRect().bottom
    };
  });
  // The gradient text's right padding (.12em) pulls the box's centre slightly right.
  expect(Math.abs(title.centre - viewport.width / 2), '404 code centred').toBeLessThanOrEqual(12);
  expect(actionsBottom, '404 content fits the first screen').toBeLessThanOrEqual(viewport.height);

  const shot = await page.screenshot({ fullPage: true, path: `/out/screens/${testInfo.project.name}-404.png` });
  await testInfo.attach(`${testInfo.project.name}-404`, { body: shot, contentType: 'image/png' });
});

test('the private design page is kept out of search engines', async ({ page }) => {
  await open(page, '/design/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});
