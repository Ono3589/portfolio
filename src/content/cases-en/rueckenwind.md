---
title: 'Rückenwind: a clear answer every morning on whether it is a bike day'
status: live
aiVisible: true
featured: false
summary: 'A web app for my eBike commute. It checks the weather for the ride there and back, tells me in the morning whether to take the bike, and tracks kilometers, savings compared to the car and calories.'
client: Own project, non-commercial
industry: Mobility / everyday life
year: 2026
period: Fall 2026
liveUrl: https://ono3589.github.io/rueckenwind/
role:
- AI
- Design
services:
- Product design
- Logo
- Web app
- Push notifications
tools:
- Claude Code
- Open-Meteo
- Cloudflare
aiUsage:
  level: zentral
  description: 'Built with Claude Code. I created most of the design and the logo myself.'
  models:
  - Claude
challenge: 'I ride an eBike to work, with a Bosch drive and the Purion controls I worked on myself in 2020. Every morning brings the same question: is the weather right now, and will it still be right on the way home in the evening?'
approach:
- Designed a bike weather score from 0 to 100 that rates temperature, rain risk, rainfall, wind and gusts separately for the ride there and back
- Created three profiles (Relaxed, Balanced, Hardcore) that can be adjusted down to every threshold
- Built a morning push notification with changing lines such as “Head out now!” or “Better take the car”
- Added a summary that adds up kilometers, cost compared to my own car, calories and CO₂
- 'Built in data protection from the start: everything stays on the device, and the push service only knows a rounded midpoint of the route'
outcomes:
- metric: Use
  value: daily
  context: on my own commute, since fall 2026
cover:
  image: ../../assets/cases/rueckenwind/drei-screens.webp
  alt: 'Three iPhones with Rückenwind: the start screen with a cyclist against the evening sun, the day view with 100 out of 100 points and “Ja, rollen!” (“Yes, let’s roll!”), and the choice of bike weather profiles.'
  aiLabel: 'Cyclist illustrations in the app, created with AI. The screens are real.'
gallery:
- image: ../../assets/cases/rueckenwind/heute.webp
  alt: 'iPhone with the day view: bike weather 100 out of 100, “Ja, rollen!” (“Yes, let’s roll!”), cards for the ride there and back with temperature, rain risk and wind, below them tips to turn on lights and wear gloves.'
  aiLabel: 'Cyclist illustrations in the app, created with AI. The screens are real.'
  caption: 'One answer for the whole day: the ride there and back rated separately'
- image: ../../assets/cases/rueckenwind/radwetter-profile.webp
  alt: 'iPhone with the three bike weather profiles Entspannt, Ausgewogen and Hartgesotten (Relaxed, Balanced, Hardcore), each with minimum temperature, rain risk and wind limit.'
  aiLabel: 'Cyclist illustrations in the app, created with AI. The screens are real.'
  caption: 'Three profiles to start with, every threshold can be adjusted'
related:
- e-bike-remote
internalNote: 'Englische Fassung von src/content/cases/rueckenwind.md (Dezember 2026). Fakten nur dort ändern und hier nachziehen. Die App selbst ist deutsch, deshalb stehen deutsche Begriffe im Alt-Text mit Übersetzung.'
---
