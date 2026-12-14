---
title: 'Rückenwind: jeden Morgen eine klare Antwort, ob heute ein Radtag wird'
status: draft
aiVisible: true
featured: false
summary: 'Eine Web-App für meinen Arbeitsweg mit dem E-Bike. Sie prüft das Wetter für Hin- und Rückweg, sagt morgens, ob das Rad drankommt, und zählt Kilometer, Ersparnis gegenüber dem Auto und Kalorien.'
client: Eigenes Projekt, nicht kommerziell
industry: Mobilität / Alltag
liveUrl: https://ono3589.github.io/rueckenwind/
role:
- AI
- Design
services:
- Produktdesign
- Web-App
- Push-Benachrichtigungen
tools:
- Claude
- Open-Meteo
- Cloudflare
aiUsage:
  level: zentral
  description: 'ANNAHME: Mit Claude gebaut. Idee, Bewertungslogik und Gestaltung lagen bei mir.'
  models:
  - Claude
challenge: 'Ich fahre mit dem E-Bike zur Arbeit, mit einem Bosch-Antrieb und der Purion-Bedienung, an der ich 2020 selbst mitgearbeitet habe. Jeden Morgen stellt sich dieselbe Frage: Passt das Wetter jetzt, und passt es auch am Abend auf dem Rückweg?'
approach:
- Einen Radwetter-Wert von 0 bis 100 entworfen, der Temperatur, Regenrisiko, Regenmenge, Wind und Böen für Hin- und Rückweg getrennt bewertet
- Drei Profile angelegt (Entspannt, Ausgewogen, Hartgesotten), die sich bis auf jede Schwelle anpassen lassen
- Eine Morgenmeldung als Push gebaut, mit wechselnden Sätzen wie „Jetzt losfahren!“ oder „Nimm lieber das Auto“
- Eine Bilanz ergänzt, die Kilometer, Kosten gegenüber dem eigenen Auto, Kalorien und CO₂ zusammenrechnet
- Datenschutz von Anfang an mitgedacht: Alles bleibt auf dem Gerät, der Push-Dienst kennt nur einen gerundeten Mittelpunkt der Strecke
related:
- e-bike-remote
internalNote: |-
  Von Onofrio im Case-Durchgang 2026-12-14 vorgeschlagen, statt Needou. Funktionen aus der App selbst (Stand 2026-12-14, Test mit Markgröningen nach Ludwigsburg).
  ANNAHME: Jahr, Werkzeuge (Claude?) und eigene Nutzung fehlen noch; draft bis bestätigt.
---
