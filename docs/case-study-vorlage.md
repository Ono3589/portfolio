---
# Vorlage für eine neue Case Study.
# Datei kopieren nach src/content/cases/<slug>.md. Der Dateiname wird zur URL.
# Alle Felder werden beim Build gegen das Schema in src/content.config.ts geprüft
# und landen automatisch in: Seite, JSON-LD, /cases/<slug>.json, /cases/<slug>.md, llms.txt.
title: Projekttitel, der das Ergebnis benennt
summary: Ein bis zwei Sätze, max. 240 Zeichen. Was war das Problem, was hat sich verändert?
client: Kunde oder "Vertraulich"
industry: Branche
year: 2026
role: [Design, Strategie, AI]        # eine oder mehrere
services: [Positionierung, UI/UX]
tools: [Figma, Claude]
aiUsage:                              # optional
  level: unterstützend                # keine | unterstützend | zentral
  description: Wofür KI konkret eingesetzt wurde und was der Mensch entschieden hat.
  models: [Claude]
challenge: Die Ausgangslage in einem Satz.
approach:
  - Schritt 1
  - Schritt 2
outcomes:                             # optional, möglichst messbar
  - metric: Was gemessen wurde
    value: "+20 %"
    context: Zeitraum oder Quelle
featured: false
draft: true                           # true = nur lokal sichtbar
related: []                           # Slugs anderer Cases
---

<!--
Freitext der Case Study. Herausforderung und Vorgehen stehen schon strukturiert im Frontmatter.
Hier nur ergänzen, was dort nicht hineinpasst, z. B.:
## Gestaltung
## AI im Prozess
## Wirkung
## Learnings
-->
