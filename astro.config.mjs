import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkObsidianCallouts from './src/plugins/remark-obsidian-callouts.mjs';

// The /design/ style page is private: it's only built when RAMPART_DESIGN=1, which only the test
// container sets (compose.yaml). The deploy never sets it, and container-test.sh checks that.
// The project has no Node type definitions, so read process.env through a loosely typed globalThis.
const env = /** @type {{ process?: { env: Record<string, string | undefined> } }} */ (globalThis).process?.env ?? {};

/** @type {import('astro').AstroIntegration} */
const designPage = {
  name: 'rampart-design-page',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (env.RAMPART_DESIGN === '1') injectRoute({ pattern: '/design', entrypoint: './src/design/index.astro' });
    }
  }
};

export default defineConfig({
  site: 'https://rampart.jdru.dev',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [mdx(), designPage],
  markdown: {
    processor: unified({ remarkPlugins: [remarkObsidianCallouts] }),
    shikiConfig: { theme: 'github-dark' }
  }
});
