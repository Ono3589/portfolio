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

// CMS (Keystatic):
// - Dev-Server: Integration mit Admin unter /keystatic, speichert direkt in die Dateien (lokaler Modus).
// - Build: statische Admin-Seite /keystatic, die API läuft als Cloudflare Pages Function (functions/api/keystatic).
//   Speichern erzeugt einen Commit auf main, Cloudflare baut danach neu. Die übrige Seite bleibt rein statisch.
const isDev = process.argv.includes('dev');

/** @type {import('astro').AstroIntegration} */
const keystaticAdmin = {
  name: 'keystatic-admin-static',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({ pattern: '/keystatic', entrypoint: './src/cms/admin.astro', prerender: true });
    },
  },
};

export default defineConfig({
  site: SITE,
  integrations: [
    react(),
    mdx(),
    // hreflang-Paare in der Sitemap: / ↔ /en/. Ohne Admin und 404.
    sitemap({
      i18n: { defaultLocale: 'de', locales: { de: 'de-DE', en: 'en-US' } },
      filter: (page) => !page.includes('/keystatic') && !/\/404\/?$/.test(page),
    }),
    en404,
    ...(isDev ? [keystatic()] : [keystaticAdmin]),
  ],
  vite: { plugins: [tailwindcss()] },
  // Deutsch ist Standard und ohne Präfix, Englisch unter /en/. Texte der Oberfläche: src/i18n/ui.ts.
  i18n: { defaultLocale: 'de', locales: ['de', 'en'], routing: { prefixDefaultLocale: false } },
});
