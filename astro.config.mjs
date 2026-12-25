import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL and BASE_PATH let the same code run at a domain root or in a
// sub-folder such as GitHub Pages (BASE_PATH=/Sample-Website).
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  image: { responsiveStyles: false },
  build: { inlineStylesheets: 'auto' },
  // Keep fonts and scripts as files so the content security policy can stay strict.
  vite: { build: { assetsInlineLimit: 0 } },
});
