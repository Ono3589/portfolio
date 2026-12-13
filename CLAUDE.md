# Portfolio Onofrio Di Franco

- Sprache: Deutsch. Ich-Form, Du-Ansprache.
- Keine MANN+HUMMEL-Projekte (z. B. Unify) zeigen, auch nicht in llms.txt, JSON oder der AI-Konsole.

## Design
- Barrierefreiheit: jederzeit WCAG 2.2 AA (DESIGN.md §0). Geht vor Ästhetik.
- Design-Maßstab: `DESIGN.md`. Reduziert und modern, ein Akzent (Lime), Tokens statt freier Werte.
- Nach jeder Änderung an Styles, Layout, Komponenten, Animationen oder Case-Inhalten
  den Subagent `design-guardian` aufrufen und Blocker beheben, bevor committet wird.
- Schnellcheck: `npm run design:check` (statisch) bzw.
  `npm run design:check -- --url http://localhost:4321` (mit Screenshots, axe-core,
  Tastatur- und Fokus-Test; braucht Playwright).

## Redaktion
- Maßstab für Texte: `CONTENT.md`. Einheitlich „AI“, nie „KI“.
- Nach jeder Änderung an `src/data/profile.json`, `src/content/cases/*.md` oder sichtbaren
  Texten den Subagent `redaktions-pruefer` aufrufen (Kurzbefehl: `/redaktion [slug]`).
  Blocker beheben, bevor ein Case auf `status: live` geht oder committet wird.
- Schnellcheck ohne Agent: `npm run content:check` (Exit 1 bei Blockern,
  `-- --report` schreibt `.content-check/report.md`).
- Fehlende Fakten nie erfinden: als Frage an Onofrio sammeln.
