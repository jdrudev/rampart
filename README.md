# Rampart

My notes on my career in cybersecurity: home lab builds, Hack The Box write-ups, research and side projects.

Live at [rampart.jdru.dev](https://rampart.jdru.dev).

## How it works

I write posts in Obsidian. The vault lives in a private repo, and anything I want public goes in its `public/` folder with `publish: true` set. Pushing the vault kicks off a build here, which pulls in those notes, builds the site with [Astro](https://astro.build) and deploys it to GitHub Pages.

## Running it locally

```bash
npm install
npm run content -- tests/fixtures/public   # or the path to the vault's public/ folder
npm run dev
```

Checks:

```bash
npm test
npm run check
npm run build
```

## Post frontmatter

```yaml
---
title: Post title
date: 2026-12-04
description: One-line summary
tags: [homelab]
publish: true
---
```

`description`, `tags`, `updated` and `slug` are optional. The build fails rather than publishing a broken post, for example on wikilinks, links to unpublished notes, missing images, bad dates or unfilled template placeholders. The failed run's summary page lists what to fix.
