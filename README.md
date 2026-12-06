# Rampart

My notes on my career in cybersecurity: home lab builds, Hack The Box write-ups, research and side projects.

Live at [rampart.jdru.dev](https://rampart.jdru.dev).

## How it works

I write posts in Obsidian. The vault lives in a private repo, and anything I want public goes in its `public/` folder with `publish: true` set. Pushing the vault kicks off a build here, which pulls in those notes, builds the site with [Astro](https://astro.build) and deploys it to GitHub Pages.

## Running it locally

Everything runs in a container; nothing is installed on the host. With Docker running:

```bash
docker compose run --rm test
```

That copies the repo into the [Playwright image](https://playwright.dev/docs/docker), then runs the unit tests, `astro check`, a build from the sample posts in `tests/fixtures/public`, and the browser tests in `tests/e2e`. Results land in `test-results/`: `report/index.html` for the full report and `screens/` for screenshots of each page on desktop and mobile, including a private `/design/` page showing every token and component. That page is built only in the container and never deployed.

The browser tests check that every page uses the page template, that the fonts load, and that the header, eyebrow and title sit in exactly the same place on every page. The image version in `compose.yaml` must match `@playwright/test` in `package.json`.

To browse the built site, private `/design/` page included:

```bash
docker compose up preview
```

Then open http://localhost:4321 (or `/design/`). It serves the sample posts and is published on `127.0.0.1` only, so nothing else on the network can reach it. Ctrl+C stops it. Run it again after a change to rebuild.

## Adding a page

Build new pages on `src/components/PageLayout.astro`, not `BaseLayout` directly. It draws the backdrop, eyebrow, title and spacing every page shares. Colours, widths and spacing come from the tokens at the top of `src/styles/global.css`.

## Post frontmatter

```yaml
---
title: Post title
date: 2026-12-04
updated: 2026-12-06
description: One-line summary
tags: [homelab]
slug: custom-url
unlisted: false
publish: true
---
```

`title`, `date` and `publish: true` are required; the rest are optional. `updated` adds an "updated" date to the post, `slug` sets the URL (`/blog/<slug>/`) instead of using the filename, and `unlisted` is covered below.

For a starting point, copy [`templates/Blog post.md`](templates/Blog%20post.md) into the vault's templates folder and create posts with Obsidian's **Templates: Insert template**, which fills in `{{title}}` and `{{date}}`.

`unlisted: true` builds the post at its URL but leaves it off the home page, the posts page, search and the post count, and asks search engines not to index it. The build logs count unlisted posts without naming them, and a listed post can't link to one. It's hidden, not secret: anyone with the URL can open it.

The build fails rather than publishing a broken post, for example on wikilinks, links to unpublished notes, missing images, bad dates or unfilled template placeholders. The failed run's summary page lists what to fix.
