import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import remarkObsidianCallouts from './src/plugins/remark-obsidian-callouts.mjs';

export default defineConfig({
  site: 'https://rampart.jdru.dev',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [mdx()],
  markdown: {
    remarkPlugins: [remarkObsidianCallouts],
    shikiConfig: { theme: 'github-dark' }
  }
});
