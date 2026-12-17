# Portfolio Onofrio · Designer, Stratege, AI Early Adopter

Erste Version (V1) eines modernen, dynamischen und **AI-ready** Portfolios.

## Stack

| Bereich | Wahl | Warum |
|---|---|---|
| Framework | [Astro 7](https://astro.build) | Statisches HTML, extrem schnell, Content Collections mit Schema, interaktive Inseln nur dort, wo nötig |
| Styling | Tailwind CSS 4 | Design-Tokens in `src/styles/global.css` (`@theme`) |
| Animation | [Motion](https://motion.dev) | React-Animationen im Hero und in der Konsole, Scroll-Reveals per `inView` |
| Interaktiv | React 19 (nur als Inseln) | Hero mit Punktfeld, „Frag mein Portfolio“-Konsole |

## Starten

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # Typprüfung + statischer Build nach dist/
```

## AI-ready: Was Maschinen hier finden

| Pfad | Inhalt |
|---|---|
| `/llms.txt` | Kurzindex nach [llmstxt.org](https://llmstxt.org) |
| `/llms-full.txt` | Profil und alle Cases im Volltext |
| `/profile.json` | Person, Rollen, Skills, Links, schema.org-Person |
| `/cases/<slug>.json` | Case Study als strukturiertes JSON |
| `/cases/<slug>.md` | Case Study als sauberes Markdown |
| JSON-LD im `<head>` | `Person`, `WebSite`, `CreativeWork` pro Case |
| `/robots.txt` | KI-Crawler ausdrücklich erlaubt |
| `/sitemap-index.xml` | Sitemap |

Alles wird beim Build aus **einer Quelle** erzeugt: `src/data/profile.ts` und `src/content/cases/*.md`.

## Neue Case Study anlegen

1. `docs/case-study-vorlage.md` nach `src/content/cases/<slug>.md` kopieren.
2. Felder ausfüllen. Der Build bricht ab, wenn ein Pflichtfeld fehlt (Schema: `src/content.config.ts`).
3. `beispiel-ai-service.md` löschen, sobald ein echter KI-Case da ist.

## Struktur

```
src/
  content.config.ts        Schema der Case Studies
  content/cases/           Case Studies (Markdown/MDX)
  data/profile.ts          Person, Rollen, Positionierung
  components/              Hero, DotField, PromptConsole (React + Motion)
  layouts/Base.astro       Head, SEO, JSON-LD, Navigation
  lib/                     JSON-LD-, llms.txt- und Case-Helfer
  pages/                   Seiten und maschinenlesbare Endpoints
docs/case-study-vorlage.md
```

## Deployment-Vorschlag

**Empfehlung: Cloudflare Pages** (Alternative: Vercel). Beides funktioniert ohne Codeänderung, da die Seite rein statisch ist.

- Domain: `https://www.odifranco.de` (Standard in `astro.config.mjs`, per `SITE_URL` überschreibbar). DNS bleibt bei Strato (E-Mail läuft dort): `www` ist ein CNAME auf `odifranco.pages.dev`, `odifranco.de` leitet bei Strato per 301 auf `https://www.odifranco.de` um.
- Cloudflare Pages: Projekt `odifranco`, Build `npm run build`, Output `dist`, Production branch `main`. Vorab-Adresse `odifranco.pages.dev` ist per `public/_headers` auf noindex gesetzt.
- Vercel: Repo importieren, Framework „Astro“ wird erkannt, `SITE_URL` setzen. Sehr komfortable Preview-Deployments pro Branch.

## Annahmen (bitte prüfen)

Alle Annahmen sind im Code mit `ANNAHME` markiert (`grep -rn ANNAHME src`).

- **Texte**: Positionierung, Summary und Skills sind Entwürfe auf Basis von odifranco.de (Designer seit 2013, KI aktiv seit 2024, UX Lead).
- **Kontakt**: E-Mail von odifranco.de übernommen, LinkedIn fehlt noch.
- **Cases**: Instagrid Design System und Instagrid App sind Gerüste mit Platzhaltertext, ohne Jahr und Kennzahlen. Der KI-Case ist ein reines Beispiel mit Beispielzahlen. Weitere Cases von odifranco.de (Smartglasses, MeasureOn, E-Bike Remote, Car Infotainment) folgen.
- **Konsole**: Antwortet in V1 lokal per Stichwortabgleich aus den Portfolio-Daten, ohne LLM. Nächster Schritt: Endpoint mit Claude anbinden.
- **KI-Crawler**: Bewusst erlaubt, für Sichtbarkeit in KI-Antworten.
- **Sprache**: Nur Deutsch. Englisch kann über Astro i18n ergänzt werden.
