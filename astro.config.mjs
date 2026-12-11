import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://hedonia.ma',
  trailingSlash: 'never',
  compressHTML: true,
  devToolbar: {
    enabled: false,
  },
  build: {
    inlineStylesheets: 'auto',
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.includes('/404') &&
        !page.includes('/boutique') &&
        !page.includes('/collection-2027') &&
        !page.includes('/commande') &&
        !page.includes('/equipe') &&
        !page.includes('/about'),
      lastmod: new Date(),
      serialize(item) {
        const url = item.url;
        if (url === 'https://hedonia.ma/' || url === 'https://hedonia.ma') {
          item.priority = 1;
          item.changefreq = 'weekly';
        } else if (url === 'https://hedonia.ma/en') {
          item.priority = 0.9;
          item.changefreq = 'weekly';
        } else if (url.includes('/maison') || url.includes('/idees-cadeaux')) {
          item.priority = 0.9;
          item.changefreq = 'weekly';
        } else if (url.includes('/collections/')) {
          item.priority = 0.8;
          item.changefreq = 'weekly';
        } else {
          item.priority = 0.7;
          item.changefreq = 'monthly';
        }
        return item;
      },
    }),
  ],
  vite: {
    envPrefix: ['PUBLIC_', 'VITE_'],
    build: {
      cssMinify: true,
    },
  },
});
