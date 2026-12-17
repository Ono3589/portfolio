# CMS online (Keystatic im GitHub-Modus)

Inhalte lassen sich unter https://www.odifranco.de/keystatic im Browser bearbeiten.
Anmeldung per GitHub. Nur wer Schreibrechte am Repo `Ono3589/portfolio` hat, kommt rein.
Jedes Speichern ist ein Commit auf `main`, Cloudflare Pages baut die Seite danach neu (ca. 1 bis 2 Minuten).

## Aufbau

- `src/cms/admin.astro` + `src/cms/Admin.tsx`: statische Admin-Seite, nur im Build (Integration in `astro.config.mjs`).
- `public/_redirects`: alle `/keystatic/*` liefern diese Seite, das Routing macht Keystatic im Browser.
- `functions/api/keystatic/[[path]].ts`: API als Cloudflare Pages Function (Login, Lesen, Schreiben). Cloudflare baut `functions/` beim Deploy automatisch.
- `keystatic.config.ts`: online immer GitHub, im Dev-Server lokal (`npm run dev`, dann http://127.0.0.1:4321/keystatic).
- Die übrige Seite bleibt rein statisch, kein SSR-Adapter.

## Einmalige Einrichtung

1. **GitHub-App anlegen** (lokal auf dem Mac, im Repo-Ordner):
   `PUBLIC_KEYSTATIC_STORAGE=github npm run dev`, dann http://127.0.0.1:4321/keystatic öffnen.
   Keystatic führt durch „Create GitHub App“. Danach liegen die vier Werte in `.env` (wird nicht committet).
2. **App auf das Repo installieren**: Keystatic fragt danach, sonst unter github.com > Settings > Developer settings > GitHub Apps > die App > Install App, nur `portfolio` auswählen.
3. **Callback-Adresse ergänzen**: In den Einstellungen der App unter „Callback URL“ hinzufügen:
   `https://www.odifranco.de/api/keystatic/github/oauth/callback`
   (optional zusätzlich `https://odifranco.pages.dev/api/keystatic/github/oauth/callback`).
4. **Variablen in Cloudflare**: Workers & Pages > odifranco > Settings > Variables and Secrets, Umgebung Production.
   Aus `.env` übernehmen:
   - `KEYSTATIC_GITHUB_CLIENT_ID` (Text)
   - `KEYSTATIC_GITHUB_CLIENT_SECRET` (Secret)
   - `KEYSTATIC_SECRET` (Secret)
   - `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` (Text, wird auch beim Build gebraucht)
5. **Neu deployen**: Deployments > letztes Deployment > Retry deployment.
6. Testen: https://www.odifranco.de/keystatic > „Log in with GitHub“.

## Prüfen ohne Cloudflare

`npm run build`, dann `.dev.vars` mit den vier Werten anlegen und `npx wrangler pages dev dist` starten.
