# DESIGN.md: Designprinzipien für onofrio.design

Diese Datei ist der Maßstab für jede Designänderung am Portfolio. Der Subagent
`design-guardian` (`.claude/agents/design-guardian.md`) und das Skript
`npm run design:check` prüfen dagegen. Wer eine Regel ändern will, ändert sie
hier, nicht im Code.

> Leitsatz: **Weglassen, bis nur das Wichtige bleibt. Dann bewegen, was Bedeutung hat.**
> Zielgruppe sind potenzielle Arbeitgeber. Sie sollen in 10 Sekunden verstehen:
> Designer, Stratege, AI Early Adopter. Alles, was davon ablenkt, fliegt raus.

---

## 0. Barrierefreiheit: immer, ohne Ausnahme

Standard ist **WCAG 2.2, Stufe AA** (Vorgabe von Onofrio, 2026-12-08). Barrierefreiheit
steht über allen anderen Regeln: Wenn Ästhetik und Zugänglichkeit kollidieren, gewinnt
Zugänglichkeit. Jeder Verstoß ist ein **Blocker**.

- **Kontrast:** Text ≥ 4.5:1, große Schrift (≥ 24 px oder ≥ 18.7 px fett) ≥ 3:1,
  UI-Elemente, Fokusring und Icons ≥ 3:1. Lime nie als Textfarbe auf hellem Grund;
  Text auf Lime-Flächen immer `--color-ink`.
- **Tastatur:** Alles Bedienbare per Tab erreichbar, logische Reihenfolge, keine Falle.
  "Zum Inhalt springen"-Link als erstes Fokusziel.
- **Fokus sichtbar:** `:focus-visible` mit 2 px Outline in Lime, Abstand 2 px. Nie
  `outline: none` ohne Ersatz. Fokus wird nicht von Sticky-Elementen verdeckt (2.4.11).
- **Zielgröße:** mindestens 24 × 24 px (2.5.8), Ziel 44 × 44 px auf Mobile.
- **Struktur:** `<html lang="de">`, genau ein `h1`, keine Sprünge in der Überschriften-
  Hierarchie, Landmarks `header`, `nav`, `main`, `footer`. Links sagen, wohin sie führen
  (kein "hier klicken"); externe Links kündigen sich an.
- **Bilder und Medien:** Jedes Bild hat `alt`; Deko-Bilder `alt=""`. Videos ohne Ton
  oder mit Untertiteln, nie Autoplay mit Ton.
- **Bewegung:** `prefers-reduced-motion` respektieren. Nichts blinkt öfter als 3× pro
  Sekunde. Dauerhafte Animation (Punktfeld) ist pausierbar oder steht bei Reduced Motion still.
- **Dynamik und AI-Konsole:** Antworten in einer `aria-live="polite"`-Region, Eingabe
  mit sichtbarem Label, Fehlermeldungen als Text, nicht nur als Farbe.
- **Wechselnde Headline (Hero C):** Screenreader lesen eine stabile Fassung
  (z. B. alle drei Begriffe), der Wechsel selbst ist `aria-hidden`.
- **Zoom und Umbruch:** bei 200 % Zoom und 320 px Breite ohne Inhaltsverlust (1.4.10),
  Textabstände dürfen vom Nutzer erhöht werden (1.4.12).

## 1. Grundhaltung

1. **Reduziert.** Jedes Element muss eine Aufgabe haben. Dekoration nur, wenn sie
   die Positionierung trägt (z. B. das Punktfeld im Hero als Bild für AI/Daten).
2. **Modern.** Große, ruhige Typografie, viel Weißraum (hier: Dunkelraum), klare
   Raster, präzise Bewegung. Keine Trends, die in 12 Monaten alt wirken
   (Glassmorphism, Neon-Glow überall, 3D-Blobs, Emoji-Deko).
3. **Inhalt vor Effekt.** Eine Animation, die den Text verzögert, ist ein Fehler.
4. **Ein Akzent.** Die Seite hat genau eine Signalfarbe. Sie markiert das
   Wichtigste auf dem Screen, nicht alles Mögliche.
5. **AI-ready heißt auch: semantisch.** Sauberes HTML, echte Überschriften-Hierarchie,
   Alt-Texte. Was Menschen gut lesen, lesen auch Maschinen gut.

## 1a. Kein AI Slop (Vorgabe von Onofrio, 2026-12-08)

Die Seite soll nach einem Menschen mit Haltung aussehen, nicht nach einem Generator.
Jedes dieser Muster ist ein **Blocker**:

- **Keine Textmarker-Highlights:** kein `<mark>`, keine farbig hinterlegten Wörter,
  kein `.accent-mark`, keine Lime-Balken unter oder hinter Text.
- **Keine Unterstreichungen als Gestaltung:** keine unterstrichenen Wörter, keine
  animierten Underlines, keine `decoration-*`-Spielereien. Betonung entsteht durch
  Größe, Gewicht oder `text-lime-fg`, nicht durch Linien am Text.
- **Kein Gradient-Text** (`bg-clip-text`, `text-transparent` mit Verlauf), kein Glow,
  kein `text-shadow`.
- **Keine Emojis** in Überschriften, Bullets oder Buttons. Keine ✨🚀💡.
- **Keine Floskeln:** "leidenschaftlich", "innovative Lösungen", "nahtlos",
  "maßgeschneidert", "ganzheitlich", "Synergien", "Mehrwert schaffen", "am Puls der Zeit",
  "auf das nächste Level", "revolutionär", "Game Changer", "Tauche ein", "entfesseln",
  "In einer Welt, in der …", "Nicht nur X, sondern Y". Lieber konkret: Zahl, Name, Ergebnis.
- **Keine Deko-Muster von der Stange:** Dreier-Icon-Kacheln mit generischen Icons,
  Bento-Grids ohne Inhalt, "Trusted by"-Logo-Bänder, Sternchen-Badges, "New ✨"-Pills.
- **Keine generischen Bilder:** keine KI-generierten Personen, Roboter, Gehirne oder
  Glühbirnen als Symbol für AI.

**Links im Fließtext:** Sie müssen erkennbar sein (WCAG 1.4.1), ohne Unterstrich.
Deshalb gilt: Links möglichst aus dem Fließtext herausnehmen (eigene Zeile, Pfeil →,
Button). Bleibt ein Link im Satz, dann mit `text-lime-fg` und Gewicht 500 (Kontrast
≥ 3:1 zum umgebenden Text plus Gewicht als Nicht-Farb-Merkmal). Beim Fokus erscheint
der Fokusring.

## 2. Farbe

| Rolle            | Token (`src/styles/global.css`, `@theme`) | Wert        | Regel |
|------------------|--------------------------------------------|-------------|-------|
| Hintergrund      | `--color-ink`                              | `#0a0a0d`   | Eine Grundfläche, keine harten Farbwechsel zwischen Sektionen |
| Fläche           | `--color-ink-2`                            | `#121218`   | Für Karten und Meta-Boxen |
| Linie            | `--color-line`                             | `#24242d`   | 1 px, nie dicker |
| Text             | `--color-paper`                            | `#f2f0ea`   | Fließtext und Headlines |
| Text gedämpft    | `--color-mute`                             | `#8d8b95`   | Sekundärtext, Labels |
| **Akzent**       | `--color-lime`                             | `#c6ff3d`   | Nur als Fläche (CTA, Status-Punkt). Max. **2 Akzent-Elemente pro Viewport** |
| Akzent als Text  | `--color-lime-fg`                          | dunkel `#c6ff3d`, hell `#0a0a0d` | Einzige erlaubte Akzent-Textfarbe (`text-lime-fg`); im hellen Theme neutral, Lime dort nur als Fläche |
| Text auf Lime    | `--color-on-lime`                          | `#0a0a0d`   | Pflicht für jeden Text auf `bg-lime` |

**Drei Themes:** dunkel (Standard), hell (`html[data-theme="light"]`) und Bauhaus
(`html[data-theme="bauhaus"]`), Umschalter in der Nav, `?theme=…` für Vorschauen.
Jede Änderung muss in **allen drei** Themes AA erfüllen.

Bauhaus-Ausnahmen (nur in diesem Theme): Schrift Jost Variable für Display und Text,
Radius überall 0, Rahmen 1 px, Überschriften Gewicht 400 bis 450, geometrische Formen
in Haarlinien (`GeoField`, `.bh-shape`, `.bh-card`) als einzige Dekoration;
Zeiger-Parallaxe nur dort, ab 768 px und statisch bei Reduced Motion. Lime bleibt der einzige Akzent. Im hellen Theme wird ein betontes Wort über `text-lime-fg` gefärbt,
nie mit Textmarker hinterlegt. `text-lime` direkt ist verboten.

Regeln:
- Farben nur über Tokens. Keine Hex-, RGB- oder HSL-Werte in Komponenten, keine
  Tailwind-Arbitrary-Colors wie `text-[#abc]`.
- **Kein zweiter Akzent** (entschieden von Onofrio, 2026-12-08). Lime ist die einzige
  Signalfarbe, auch auf Case-Seiten. Kein Violett, kein Coral, keine Case-Farben.
  Hervorhebungen wie "KI-Einsatz" laufen über Lime oder neutral (Linie, Fläche).
- Ausnahme Glas: Die Sticky-Nav darf `bg-ink/70` mit Blur nutzen, sonst nirgends.
- Verläufe nur als sehr dezenter Hintergrund-Glow im Hero (Deckkraft ≤ 12 %).
  Ein Verlauf darf nie sichtbar "abreißen" (harte Kante beim Scrollen).
- Kontrast: Fließtext ≥ 4.5:1, große Schrift ≥ 3:1 (WCAG AA).

## 3. Typografie

- **Zwei Familien, eine Mono:** Display = Space Grotesk Variable (`--font-display`), Text = Inter Variable (`--font-sans`),
  Mono nur für Labels, Nummern und Code.
- Skala (rem): `0.75 · 0.875 · 1 · 1.125 · 1.375 · 2 · 3 · 4.5 · 7`. Keine Zwischengrößen.
- Max. **4 Schriftgrößen pro Screen** sichtbar.
- Gewichte: 400 und 500 (Text), 500 und 600 (Display). Kein Bold-Gewitter, kein 800/900.
- Headlines: Satzschreibung, Zeilenabstand 1.0 bis 1.1, `letter-spacing` leicht negativ.
- Fließtext: 60 bis 75 Zeichen Zeilenlänge, Zeilenabstand 1.5 bis 1.6.
- Keine Eyebrow-Labels über Überschriften ("01 · Profil", gesperrte Versal-Mono-Zeilen)
  und keine Deko-Nummerierung von Sektionen. Metazeilen stehen unter der Summary.
- `text-wrap: balance` für h1 bis h3, `pretty` für Fließtext.
- Jede Überschrift kommt pro Seite nur einmal vor (keine doppelten "Vorgehen").

## 4. Raster und Abstand

- 4-px-Basis, genutzt werden: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128 · 160`.
- Keine Arbitrary-Abstände wie `mt-[37px]`.
- Inhaltsbreite: Seite max. 1232 px, Lesetext max. 720 px.
- Sektionen atmen: Abstand zwischen Sektionen ≥ 96 px Desktop, ≥ 64 px Mobile.
- Mobile ab 360 px ohne horizontales Scrollen.

## 5. Form

- Radius-Set: `rounded-none` (Linien, Bilder), `rounded-2xl` (Karten), `rounded-full` (Buttons, Chips). `rounded-3xl` nur für große Medienflächen.
- Keine Schatten. Tiefe entsteht durch Fläche und Linie. Ausnahme: Fokusring (§0).
- Icons: ein Set, Strichstärke 1.5, nur wo sie Bedeutung tragen.
- Bilder: echte Arbeit statt Stockfotos. Mockups ruhig, ohne schräge 3D-Perspektiven.
- AI-generierte Bilder oder Bildteile (z. B. eine Mockup-Szene) tragen immer eine
  sichtbare Kennzeichnung (`aiLabel`, Komponente `AiLabel`): als Bildunterschrift auf
  der Case-Seite und als Label „Bild mit AI generiert“ auf der Case-Karte (dort `aria-hidden`, weil das
  Cover dekorativ ist; Screenreader hören am Kartenende „Titelbild mit AI generiert.“).
  Nie nur im Alt-Text (Blocker).

## 6. Bewegung (hyperdynamisch, aber kontrolliert)

- Bewegung erklärt etwas: Einstieg, Reihenfolge, Zustand, Antwort der AI.
- Dauern: Mikro 150 bis 250 ms, Übergänge 300 bis 500 ms, Hero-Intro max. 900 ms gesamt.
- Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)` (ease-out) für Eintritte. Kein Bounce, kein Elastic.
- Max. **eine dauerhafte Ambient-Animation pro Viewport** (aktuell: Punktfeld im Hero).
- Scroll-Reveals: nur `opacity` und `translateY ≤ 16 px`, einmalig, nicht bei jedem Scroll.
- Animiert werden nur `transform` und `opacity` (keine Layout-Properties).
- `prefers-reduced-motion: reduce` schaltet alles bis auf Farbwechsel ab. Pflicht.
- Text ist nach spätestens 600 ms lesbar.

## 7. Inhalt und Ton

- Ich-Form, Du-Ansprache, kurze Sätze. Deutsch.
- Keine Platzhalter auf veröffentlichten Seiten (`Platzhalter`, `Lorem`, `TODO`).
- Freigaben beachten: keine MANN+HUMMEL-Projekte (z. B. Unify) als Case.
- Pro Case oben: Rolle, Leistung, Tools, AI-Einsatz. Danach Herausforderung, Vorgehen, Ergebnis.

## 8. Streichliste: das kommt nicht rein

Glassmorphism · Neon-Glow auf Text · Textmarker · Unterstreichungen · Gradient-Text · Emojis · Cursor-Follower · Partikel überall ·
Parallax auf mehr als einer Ebene · Karussells · Skill-Balken in Prozent ·
Logo-Wände ohne Kontext · Emojis als Deko · mehr als 2 CTAs pro Screen ·
Ladebildschirme · Sound.

## 9. Prüfroutine

1. `npm run design:check` (statische Regeln im Code).
   Bei `--url` läuft zusätzlich axe-core (WCAG 2.2 AA) plus Tastatur- und Fokus-Test.
2. `npm run design:check -- --url http://localhost:4321` (Screenshots Desktop + Mobile
   und Messungen im Browser, Bericht in `.design-check/report.md`).
3. Bei größeren Gestaltungsfragen zusätzlich den Skill `impeccable` (`.claude/skills/impeccable`)
   nutzen; seine Verbote gelten hier mit.
4. Den Subagent fragen: *"design-guardian, prüf die letzten Änderungen."*
   Er liest diesen Bericht, schaut die Screenshots an und urteilt gegen dieses Dokument.

Bewertung: **Blocker** (Regel verletzt, muss weg) · **Hinweis** (Geschmack, abwägen) ·
**Lob** (bewahren). Ein PR mit Blockern geht nicht live.
