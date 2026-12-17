# CONTENT.md: Redaktionsleitfaden für das Portfolio

Maßstab für alle Texte auf der Website und in den Maschinen-Ausgaben
(llms.txt, JSON-Endpunkte, AI-Konsole). Gilt für `src/data/profile.json`,
`src/content/cases/*.md` und sichtbare Texte in `src/components` und `src/pages`.

Geprüft wird mit `node scripts/content-check.mjs` (schnell, regelbasiert) und
dem Subagent `redaktions-pruefer` (liest wie ein Mensch, schlägt Formulierungen vor).

**Blocker** = darf so nicht live gehen. **Hinweis** = prüfen, ggf. bewusst so lassen.

---

## §0 Was nie erscheinen darf (Blocker)
- **Projekte von MANN+HUMMEL**, z. B. Unify (Portal, Design System, Reporting Suite).
  MANN+HUMMEL als aktueller Arbeitgeber und Rolle darf genannt werden, Projekte,
  Kunden, Zahlen und Interna von dort nicht. Das gilt auch für Cases mit `status: draft`
  und für `aiVisible`, denn das Repo selbst kann öffentlich werden.
- `internalNote` ist nur für die Pflege. Was dort steht, gehört nie in sichtbare Felder.
- Vertrauliche Kundendaten, Namen von Kolleginnen und Kollegen ohne Freigabe,
  private Kontaktdaten außer der Portfolio-E-Mail.

## §1 Veröffentlichungsreife
- In Cases mit `status: live` und im Profil: keine Arbeitsmarker wie `ANNAHME`,
  `TODO`, `folgt`, `tbd`, `Platzhalter`, `Lorem ipsum`, `???` (Blocker).
  In Entwürfen sind sie erlaubt, werden aber als Hinweis gelistet.
- Live-Cases brauchen: `summary` (max. 240 Zeichen), `challenge`, mindestens zwei
  `approach`-Schritte (Blocker, wenn leer). `year` oder `period` und mindestens ein
  `outcome` sind dringend empfohlen (Hinweis).
- `related` verweist nur auf existierende Cases. Verweist ein Live-Case auf einen
  Entwurf, läuft der Link ins Leere (Hinweis).
- Ein `aiUsage` mit Level `zentral` braucht eine Beschreibung, was die AI gemacht
  hat und was Onofrio selbst entschieden hat.

## §2 Stimme
- **Ich-Form, Du-Ansprache.** Keine Sie-Ansprache (Hinweis, im Fließtext Blocker).
  Cases sprechen nicht von „Onofrio“ in der dritten Person (Hinweis). Ausnahme:
  Felder, die nur für Maschinen gedacht sind, z. B. `name`.
- Ruhig, konkret, selbstbewusst ohne Superlative. Belege statt Behauptungen:
  Zahl, Zeitraum, Teamgröße, Ergebnis.
- Ein Begriff, eine Schreibweise. Festgelegt:
  - **AI**, nie KI (entschieden von Onofrio am 13.12.2026). Gilt auch für Zusammensetzungen:
    AI-Workflows, AI-Prototyping, AI-Einsatz.
  - **Design System** (zwei Wörter, kein Bindestrich), **UX**, **CX**, **Web-App**,
    **MANN+HUMMEL** (Großbuchstaben, Pluszeichen ohne Leerzeichen).
  - Zeiträume als `2020 – 2023` mit Halbgeviertstrich und Leerzeichen, laufend als `seit 2025`.

## §3 Kein AI Slop (Blocker)
- Floskeln: leidenschaftlich, Leidenschaft, passion, nahtlos, innovative Lösungen,
  maßgeschneidert, ganzheitlich, Synergie, Mehrwert schaffen, am Puls der Zeit,
  nächstes Level, revolutionär, Game Changer, tauche ein, entfesseln, „in einer Welt,
  in der“, „nicht nur …, sondern auch“, cutting edge, seamless, Herzblut, Reise
  (im übertragenen Sinn), Potenzial entfalten, State of the Art, bahnbrechend.
- Buzzword-Ketten: mehr als drei Schlagworte hintereinander ohne Verb.
- Emojis, Ausrufezeichen (Hinweis), Gedankenstrich-Einschübe als Stilmittel (Hinweis).
- Dreierketten („schnell, schlank und skalierbar“) höchstens einmal pro Abschnitt.

## §4 Verständlich und barrierefrei
- Sätze im Schnitt unter 20 Wörtern; ab 30 Wörtern teilen (Hinweis).
- Fachwörter und Abkürzungen beim ersten Vorkommen erklären, wenn die Zielgruppe
  sie nicht kennt (Personaler lesen mit, nicht nur Design Leads).
- Bilder in Case-Texten brauchen einen Alt-Text, der sagt, was zu sehen ist und
  warum es wichtig ist. Leerer Alt-Text nur für reine Deko (Blocker, wenn er fehlt).
  Nicht mit „Bild von“ oder „Screenshot von“ beginnen (Hinweis).
- Bilder, die ganz oder teilweise mit AI generiert sind (auch nur die Szene um einen
  echten Screenshot), werden überall sichtbar gekennzeichnet: Feld `aiLabel` am
  Titelbild bzw. Galeriebild. Der Text sagt, was generiert ist und was echt ist.
  Die Kennzeichnung erscheint auf der Case-Seite, auf der Case-Karte und im JSON
  (`aiGenerated`). Nur im Alt-Text oder in der internen Notiz reicht nicht (Blocker).
  Entschieden von Onofrio am 14.12.2026.
- Linktexte beschreiben das Ziel: nie „hier“, „mehr“, „klicken“, „Link“ (Blocker).
- Keine Information nur über Farbe, Position oder Emoji.

## §5 Fakten und Konsistenz
- Jahreszahlen und Dauer stimmen mit dem Profil überein
  (`designerSince`, `aiActiveSince`, `career`). „13 Jahre“ veraltet am 1. Januar,
  besser aus `designerSince` berechnen lassen oder „seit 2013“ schreiben.
- Case-Zeitraum passt zum Werdegang beim selben Unternehmen.
- Werdegang: jede Station hat eine Rolle (sichtbar leer wirkt unfertig).
- Kennzahlen nennen Quelle oder Zeitraum (`context`).

## §6 Positionierung und Zielgruppe
- Zielgruppe: potenzielle Arbeitgeber, Hiring Manager, Design Leads, Personaler.
  Jede Case-Zusammenfassung beantwortet in 10 Sekunden: Was war das Problem,
  was war meine Rolle, was hat sich verändert?
- Die drei Säulen **Designer, Stratege, AI Early Adopter** sind über die
  `featured`-Cases hinweg sichtbar (jede Säule mindestens einmal).
- Titel benennen das Ergebnis, nicht nur das Projekt („MeasureOn, von 2,5 auf 4,5 Sterne“).

## §7 Englische Fassung
- Die Seite gibt es auch auf Englisch unter `/en/`. Deutsch ist Original und Standard;
  Fakten werden nur im deutschen Inhalt geändert und dann in der Übersetzung nachgezogen.
- Ablage: Profiltexte in `src/data/profile.en.json` (CMS: „Profil (Englisch)“), Cases in
  `src/content/cases-en/<gleicher-slug>.md` (CMS: „Case Studies (Englisch)“). Feste Texte
  der Oberfläche in `src/i18n/ui.ts`.
- Eine Übersetzung erscheint nur, wenn der deutsche Case live ist; für AI nur, wenn beide
  `aiVisible` sind. §0 gilt in beiden Sprachen.
- Amerikanisches Englisch (`en-US`), Ich-Form, direkte Ansprache mit „you“. Gleiche Regeln
  gegen AI Slop (kein „seamless“, „passion“, „cutting-edge“, „game changer“, „unleash“).
- Gleiche Bilder in gleicher Reihenfolge, jedes `aiLabel` des Originals auch auf Englisch
  (Blocker). Steht im Bild deutscher Text, nennt der Alt-Text ihn mit Übersetzung.
- Empfehlungen bleiben in der Originalsprache. Eigennamen (Rückenwind, Purion) bleiben.
- `npm run content:check` prüft die Übersetzung mit (§7: fehlende Fassung, abweichende
  Fakten, Bilder und AI-Kennzeichnung).
