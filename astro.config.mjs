// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import keystatic from '@keystatic/astro';

// Hauptadresse www.odifranco.de (DNS bleibt bei Strato wegen E-Mail; odifranco.de leitet per 301 auf www um).
const SITE = process.env.SITE_URL ?? 'https://www.odifranco.de';

// CMS: Keystatic läuft im lokalen Modus nur im Dev-Server (/keystatic). Der Build bleibt rein statisch.
// Für Pflege im Browser ohne Dev-Server später GitHub-Modus plus Cloudflare-Adapter.
const isDev = process.argv.includes('dev');

export default defineConfig({
  site: SITE,
  integrations: [react(), mdx(), sitemap({ filter: (page) => !/\/(kontakt|lebenslauf)\//.test(new URL(page).pathname) }), ...(isDev ? [keystatic()] : [])],
  vite: { plugins: [tailwindcss()] },
  i18n: { defaultLocale: 'de', locales: ['de'] },
});
