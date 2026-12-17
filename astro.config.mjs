// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import keystatic from '@keystatic/astro';
import { existsSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Englische 404 als /en/404.html ablegen: Cloudflare Pages nimmt die nächstgelegene 404.html im Pfad.
/** @type {import('astro').AstroIntegration} */
const en404 = {
  name: 'en-404',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      const from = `${root}en/404/index.html`;
      if (!existsSync(from)) return;
      renameSync(from, `${root}en/404.html`);
      rmSync(`${root}en/404`, { recursive: true, force: true });
    },
  },
};

// Hauptadresse www.odifranco.de (DNS bleibt bei Strato wegen E-Mail; odifranco.de leitet per 301 auf www um).
const SITE = process.env.SITE_URL ?? 'https://www.odifranco.de';

// CMS: Keystatic läuft im lokalen Modus nur im Dev-Server (/keystatic). Der Build bleibt rein statisch.
// Für Pflege im Browser ohne Dev-Server später GitHub-Modus plus Cloudflare-Adapter.
const isDev = process.argv.includes('dev');

export default defineConfig({
  site: SITE,
  integrations: [
    react(),
    mdx(),
    // hreflang-Paare in der Sitemap: / ↔ /en/
    sitemap({ i18n: { defaultLocale: 'de', locales: { de: 'de-DE', en: 'en-US' } }, filter: (page) => !/\/404\/?$/.test(page) }),
    en404,
    ...(isDev ? [keystatic()] : []),
  ],
  vite: { plugins: [tailwindcss()] },
  // Deutsch ist Standard und ohne Präfix, Englisch unter /en/. Texte der Oberfläche: src/i18n/ui.ts.
  i18n: { defaultLocale: 'de', locales: ['de', 'en'], routing: { prefixDefaultLocale: false } },
});
