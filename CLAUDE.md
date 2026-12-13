# Portfolio Onofrio Di Franco

- Sprache: Deutsch. Ich-Form, Du-Ansprache.
- Keine MANN+HUMMEL-Projekte (z. B. Unify) zeigen, auch nicht in llms.txt, JSON oder der AI-Konsole.

## Redaktion
- Maßstab für Texte: `CONTENT.md`.
- Nach jeder Änderung an `src/data/profile.json`, `src/content/cases/*.md` oder sichtbaren
  Texten den Subagent `redaktions-pruefer` aufrufen (Kurzbefehl: `/redaktion [slug]`).
  Blocker beheben, bevor ein Case auf `status: live` geht oder committet wird.
- Schnellcheck ohne Agent: `node scripts/content-check.mjs` (Exit 1 bei Blockern,
  `--report` schreibt `.content-check/report.md`).
- Fehlende Fakten nie erfinden: als Frage an Onofrio sammeln.
