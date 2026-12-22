// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import keystatic from '@keystatic/astro';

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
    // Admin und Formular-Ergebnisseiten gehören nicht in die Sitemap.
    sitemap({ filter: (page) => !/\/(keystatic|kontakt|lebenslauf)(\/|$)/.test(new URL(page).pathname) }),
    ...(isDev ? [keystatic()] : [keystaticAdmin]),
  ],
  vite: { plugins: [tailwindcss()] },
  i18n: { defaultLocale: 'de', locales: ['de'] },
});
