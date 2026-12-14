---
title: 'Rückenwind: jeden Morgen eine klare Antwort, ob heute ein Radtag wird'
status: live
aiVisible: true
featured: false
summary: 'Eine Web-App für meinen Arbeitsweg mit dem E-Bike. Sie prüft das Wetter für Hin- und Rückweg, sagt morgens, ob das Rad drankommt, und zählt Kilometer, Ersparnis gegenüber dem Auto und Kalorien.'
client: Eigenes Projekt, nicht kommerziell
industry: Mobilität / Alltag
year: 2026
period: Herbst 2026
liveUrl: https://ono3589.github.io/rueckenwind/
role:
- AI
- Design
services:
- Produktdesign
- Logo
- Web-App
- Push-Benachrichtigungen
tools:
- Claude Code
- Open-Meteo
- Cloudflare
aiUsage:
  level: zentral
  description: 'Mit Claude Code gebaut. Das Design und das Logo habe ich zum großen Teil selbst entworfen und entwickelt.'
  models:
  - Claude
challenge: 'Ich fahre mit dem E-Bike zur Arbeit, mit einem Bosch-Antrieb und der Purion-Bedienung, an der ich 2020 selbst mitgearbeitet habe. Jeden Morgen stellt sich dieselbe Frage: Passt das Wetter jetzt, und passt es auch am Abend auf dem Rückweg?'
approach:
- Einen Radwetter-Wert von 0 bis 100 entworfen, der Temperatur, Regenrisiko, Regenmenge, Wind und Böen für Hin- und Rückweg getrennt bewertet
- Drei Profile angelegt (Entspannt, Ausgewogen, Hartgesotten), die sich bis auf jede Schwelle anpassen lassen
- Eine Morgenmeldung als Push gebaut, mit wechselnden Sätzen wie „Jetzt losfahren!“ oder „Nimm lieber das Auto“
- Eine Bilanz ergänzt, die Kilometer, Kosten gegenüber dem eigenen Auto, Kalorien und CO₂ zusammenrechnet
- 'Datenschutz von Anfang an mitgedacht: Alles bleibt auf dem Gerät, der Push-Dienst kennt nur einen gerundeten Mittelpunkt der Strecke'
outcomes:
- metric: Nutzung
  value: täglich
  context: auf meinem eigenen Arbeitsweg, seit Herbst 2026
cover:
  image: ../../assets/cases/rueckenwind/drei-screens.webp
  alt: 'Drei iPhones mit Rückenwind: Startbildschirm mit Radfahrer vor Abendsonne, die Tagesansicht mit 100 von 100 Punkten und „Ja, rollen!“, und die Auswahl der Radwetter-Profile.'
  aiLabel: 'Radfahrer-Illustrationen in der App, erstellt mit AI. Die Screens sind echt.'
gallery:
- image: ../../assets/cases/rueckenwind/heute.webp
  alt: 'iPhone mit der Tagesansicht: Radwetter 100 von 100, „Ja, rollen!“, Karten für Hin- und Rückweg mit Temperatur, Regenrisiko und Wind, darunter die Hinweise Licht an und Handschuhe.'
  aiLabel: 'Radfahrer-Illustrationen in der App, erstellt mit AI. Die Screens sind echt.'
  caption: 'Eine Antwort für den ganzen Tag: Hin- und Rückweg getrennt bewertet'
- image: ../../assets/cases/rueckenwind/radwetter-profile.webp
  alt: 'iPhone mit den drei Radwetter-Profilen Entspannt, Ausgewogen und Hartgesotten, jeweils mit Mindesttemperatur, Regenrisiko und Windgrenze.'
  aiLabel: 'Radfahrer-Illustrationen in der App, erstellt mit AI. Die Screens sind echt.'
  caption: 'Drei Profile als Start, jede Schwelle lässt sich anpassen'
related:
- e-bike-remote
internalNote: |-
  Illustrationen in der App mit AI erstellt (Onofrio, 14.12.2026), Bilder deshalb mit aiLabel.
  Von Onofrio im Case-Durchgang 2026-12-14 vorgeschlagen, statt Needou. Funktionen aus der App selbst (Stand 2026-12-14, Test mit Markgröningen nach Ludwigsburg).
  Claude Code, Design und Logo von Onofrio (bestätigt 2026-12-14). Gebaut Herbst 2026, tägliche Nutzung bestätigt (2026-12-14). Screenshots mit Beispielstrecke Markgröningen–Ludwigsburg, Mockups selbst gerendert (kein Apple-Material).
---
