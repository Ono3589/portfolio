import { collection, config, fields, singleton } from '@keystatic/core';

/**
 * CMS-Konfiguration (Keystatic). Admin online und im Dev-Server unter /keystatic.
 * Alle Inhalte bleiben Dateien im Repo: Profil in src/data/profile.json, Cases in src/content/cases/*.md.
 * Englisch (unter /en/): Profiltexte in src/data/profile.en.json, Cases in src/content/cases-en/<gleicher-slug>.md.
 * Was im englischen Profil fehlt (Name, Links, Werdegang, Fotos, Empfehlungen), kommt aus dem deutschen.
 * Neue Felder immer hier UND im Zod-Schema in src/content.config.ts ergänzen.
 * Neuer Inhaltstyp: neue collection() hier plus defineCollection() dort.
 */
const list = (label: string, item = 'Eintrag') =>
  fields.array(fields.text({ label: item }), { label, itemLabel: (p) => p.value || item });

// Porträt: Bild, Alt-Text (Pflicht für Barrierefreiheit) und Bildausschnitt für den Zuschnitt.
const portrait = (label: string, description: string) =>
  fields.object(
    {
      image: fields.image({
        label: 'Foto',
        directory: 'src/assets/portraits',
        publicPath: '/src/assets/portraits/',
        validation: { isRequired: true },
      }),
      alt: fields.text({
        label: 'Alt-Text',
        description: 'Beschreibt, was zu sehen ist, für Screenreader. Kurz und sachlich.',
        validation: { length: { min: 10 } },
      }),
      position: fields.text({
        label: 'Bildausschnitt',
        description: 'Welcher Punkt beim Zuschnitt sichtbar bleibt, z. B. "50% 30%" (waagerecht, senkrecht). Gesicht im oberen Drittel: zweiter Wert kleiner.',
        defaultValue: '50% 50%',
      }),
    },
    { label, description },
  );

// Case-Felder, gleich für Deutsch und Englisch (Zod-Schema: caseSchema in src/content.config.ts)
const caseFields = (lang: 'de' | 'en') => ({
    title: fields.slug({
      name: { label: 'Titel' },
      slug: {
        label: 'Adresse',
        description:
          lang === 'en'
            ? 'Muss genau so heißen wie beim deutschen Case, sonst erscheint die Übersetzung nicht. URL: /en/cases/<adresse>/'
            : 'Teil der URL: /cases/<adresse>/',
      },
    }),
    status: fields.select({
      label: 'Status',
      description:
        lang === 'en'
          ? 'Entwurf ist nur lokal sichtbar. Live erscheint nur, wenn auch der deutsche Case live ist.'
          : 'Entwurf ist nur lokal sichtbar',
      options: [
        { label: 'Entwurf', value: 'draft' },
        { label: 'Live', value: 'live' },
      ],
      defaultValue: 'draft',
    }),
    aiVisible: fields.checkbox({
      label: 'Für AI sichtbar',
      description:
        lang === 'en'
          ? 'Nimmt den Case in /en/llms.txt, die JSON-Endpunkte und den Chat auf. Gilt nur, wenn der deutsche Case auch freigegeben ist.'
          : 'Nimmt den Case in llms.txt, die JSON-Endpunkte und den Chat auf',
      defaultValue: true,
    }),
    featured: fields.checkbox({ label: 'Hervorheben', description: 'Steht oben in der Liste', defaultValue: false }),
    summary: fields.text({ label: 'Kurzbeschreibung', multiline: true, validation: { length: { min: 1, max: 240 } } }),
    client: fields.text({ label: 'Kunde' }),
    industry: fields.text({ label: 'Branche' }),
    year: fields.integer({ label: 'Jahr' }),
    period: fields.text({ label: 'Zeitraum', description: 'Statt Jahr, z. B. "2023 – 2025"' }),
    liveUrl: fields.url({ label: 'Live-Link' }),
    role: fields.multiselect({
      label: 'Rolle',
      options: [
        { label: 'Design', value: 'Design' },
        { label: 'Strategie', value: 'Strategie' },
        { label: 'AI', value: 'AI' },
      ],
    }),
    services: list('Leistungen', 'Leistung'),
    tools: list('Werkzeuge', 'Werkzeug'),
    aiUsage: fields.object(
      {
        level: fields.select({
          label: 'Anteil',
          options: [
            { label: 'keine', value: 'keine' },
            { label: 'unterstützend', value: 'unterstützend' },
            { label: 'zentral', value: 'zentral' },
          ],
          defaultValue: 'keine',
        }),
        description: fields.text({ label: 'Beschreibung', multiline: true }),
        models: list('Modelle', 'Modell'),
      },
      { label: 'AI-Einsatz', description: lang === 'en' ? 'Anteil bleibt deutsch (keine, unterstützend, zentral), die Seite übersetzt ihn.' : undefined },
    ),
    challenge: fields.text({ label: 'Herausforderung', multiline: true }),
    approach: list('Vorgehen', 'Schritt'),
    outcomes: fields.array(
      fields.object({
        metric: fields.text({ label: 'Kennzahl' }),
        value: fields.text({ label: 'Wert' }),
        context: fields.text({ label: 'Kontext' }),
      }),
      { label: 'Ergebnisse', itemLabel: (p) => `${p.fields.value.value} ${p.fields.metric.value}` },
    ),
    cover: fields.object(
      {
        image: fields.image({ label: 'Bild', directory: 'src/assets/cases', publicPath: '../../assets/cases/' }),
        alt: fields.text({ label: 'Alt-Text', description: 'Was ist zu sehen? Kurz und sachlich, für Screenreader.' }),
        aiLabel: fields.text({
          label: 'AI-Kennzeichnung',
          description: 'Pflicht, wenn das Bild ganz oder teilweise mit AI generiert ist. Erscheint sichtbar am Bild, z. B. „Ladenszene, erstellt mit Runway. Screenshot echt.“ (davor steht automatisch „AI-generiert:“). Leer lassen bei echten Fotos und Screenshots.',
        }),
      },
      { label: 'Titelbild', description: 'Erscheint auf der Case-Karte und oben auf der Case-Seite' },
    ),
    gallery: fields.array(
      fields.object({
        image: fields.image({ label: 'Bild', directory: 'src/assets/cases', publicPath: '../../assets/cases/', validation: { isRequired: true } }),
        alt: fields.text({ label: 'Alt-Text', validation: { length: { min: 10 } } }),
        caption: fields.text({ label: 'Bildunterschrift' }),
        aiLabel: fields.text({
          label: 'AI-Kennzeichnung',
          description: 'Pflicht, wenn das Bild ganz oder teilweise mit AI generiert ist. Erscheint sichtbar am Bild, z. B. „Ladenszene, erstellt mit Runway. Screenshot echt.“ (davor steht automatisch „AI-generiert:“). Leer lassen bei echten Fotos und Screenshots.',
        }),
      }),
      { label: 'Bildstrecke', itemLabel: (p) => p.fields.caption.value || p.fields.alt.value || 'Bild' },
    ),
    related: fields.multiRelationship({ label: 'Verwandte Cases', collection: lang === 'en' ? 'casesEn' : 'cases' }),
    internalNote: fields.text({ label: 'Interne Notiz', multiline: true, description: 'Nur für die Pflege. Wird nie veröffentlicht.' }),
    content: fields.markdoc({
      label: 'Freitext',
      extension: 'md',
      description: 'Ergänzt Herausforderung und Vorgehen, z. B. Gestaltung, AI im Prozess, Wirkung, Learnings',
    }),
});

// Speicherort: online (Build) immer GitHub. Im Dev-Server lokal, außer PUBLIC_KEYSTATIC_STORAGE=github
// (nur für die einmalige Einrichtung der GitHub-App über /keystatic/setup).
// Die Pages Function lädt diese Datei ohne Vite, dort fehlt import.meta.env, also GitHub.
const env = (import.meta as { env?: Record<string, string | boolean | undefined> }).env;
const useGitHub = !env || env.PROD === true || env.PUBLIC_KEYSTATIC_STORAGE === 'github';

export default config({
  storage: useGitHub ? { kind: 'github', repo: 'Ono3589/portfolio' } : { kind: 'local' },
  ui: {
    brand: { name: 'Portfolio Onofrio' },
    navigation: { Inhalte: ['profile', 'cases'], Englisch: ['profileEn', 'casesEn'], Rechtliches: ['legal'] },
  },
  singletons: {
    profile: singleton({
      label: 'Profil',
      path: 'src/data/profile',
      format: { data: 'json' },
      schema: {
        name: fields.text({ label: 'Name' }),
        givenName: fields.text({ label: 'Vorname', description: 'Steht in der Navigation neben dem Logo' }),
        currentRole: fields.text({ label: 'Aktuelle Rolle' }),
        currentEmployer: fields.text({ label: 'Aktueller Arbeitgeber' }),
        currentSince: fields.integer({ label: 'Dort seit (Jahr)' }),
        designerSince: fields.integer({ label: 'Designer seit (Jahr)' }),
        aiActiveSince: fields.integer({ label: 'AI aktiv seit (Jahr)' }),
        location: fields.text({ label: 'Standort' }),
        languages: list('Sprachen', 'Sprache'),
        roles: list('Rollen', 'Rolle'),
        heroPrefix: fields.text({ label: 'Hero: Anfang der Headline', description: 'z. B. "Ich gestalte"' }),
        heroWords: list('Hero: wechselnde Wörter', 'Wort'),
        heroSubline: fields.text({ label: 'Hero: Unterzeile' }),
        headline: fields.text({ label: 'Profil: Überschrift' }),
        summary: fields.text({ label: 'Kurzbio', multiline: true, description: 'Erscheint im Hero, in llms.txt und in JSON-LD' }),
        pillars: fields.array(
          fields.object({
            key: fields.select({
              label: 'Säule',
              options: [
                { label: 'Design', value: 'design' },
                { label: 'Strategie', value: 'strategy' },
                { label: 'AI', value: 'ai' },
              ],
              defaultValue: 'design',
            }),
            title: fields.text({ label: 'Titel' }),
            text: fields.text({ label: 'Text', multiline: true }),
            skills: list('Schwerpunkte', 'Schwerpunkt'),
          }),
          { label: 'Drei Säulen', itemLabel: (p) => p.fields.title.value },
        ),
        leadership: fields.array(
          fields.object({
            title: fields.text({ label: 'Satzanfang', description: 'z. B. "Ich führe"' }),
            text: fields.text({ label: 'Fortsetzung', multiline: true }),
          }),
          { label: 'Wie ich Teams führe', itemLabel: (p) => p.fields.title.value },
        ),
        testimonials: fields.array(
          fields.object({
            quote: fields.text({ label: 'Zitat', multiline: true, description: 'Wortlaut nicht verändern. Ergänzte Wörter in [eckige Klammern].' }),
            name: fields.text({ label: 'Name' }),
            role: fields.text({ label: 'Rolle' }),
            company: fields.text({ label: 'Firma' }),
            lang: fields.select({
              label: 'Sprache des Zitats',
              options: [
                { label: 'Deutsch', value: 'de' },
                { label: 'Englisch', value: 'en' },
              ],
              defaultValue: 'de',
            }),
            image: fields.image({
              label: 'Foto (optional)',
              directory: 'src/assets/testimonials',
              publicPath: '/src/assets/testimonials/',
            }),
          }),
          { label: 'Empfehlungen', itemLabel: (p) => `${p.fields.name.value} · ${p.fields.company.value}` },
        ),
        career: fields.array(
          fields.object({
            period: fields.text({ label: 'Zeitraum', description: 'z. B. "2017 – 2020" oder "seit 2025"' }),
            company: fields.text({ label: 'Firma' }),
            role: fields.text({ label: 'Rolle' }),
          }),
          { label: 'Werdegang', itemLabel: (p) => `${p.fields.period.value} · ${p.fields.company.value}` },
        ),
        cv: fields.file({
          label: 'Lebenslauf (PDF)',
          description: 'Leer lassen, dann erscheint kein Download-Knopf',
          directory: 'public/files',
          publicPath: '/files/',
        }),
        links: fields.object(
          {
            email: fields.text({ label: 'E-Mail' }),
            linkedin: fields.text({ label: 'LinkedIn-URL' }),
            github: fields.text({ label: 'GitHub-URL' }),
          },
          { label: 'Links' },
        ),
        portraits: fields.object(
          {
            profile: portrait('Porträt beim Profil', 'Neben der Überschrift "Über zehn Jahre Design …"'),
            career: portrait('Porträt beim Werdegang', 'Hochformat, steht neben der Liste der Stationen'),
            contact: portrait('Porträt beim Kontakt', 'Querformat, steht neben "Lass uns etwas Neues bauen"'),
          },
          {
            label: 'Porträts',
            description: 'Fotos nur zuschneiden. Die Farbstimmung passt die Seite je Theme per Filter an, das Bild selbst bleibt unverändert.',
          },
        ),
        photoCredit: fields.text({ label: 'Fotos von', description: 'Name der Fotografin oder des Fotografen, steht unten auf der Seite' }),
        availability: fields.text({ label: 'Verfügbarkeit', description: 'z. B. "Offen für neue Rollen und Gespräche"' }),
        internalNote: fields.text({ label: 'Interne Notiz', multiline: true, description: 'Nur für die Pflege. Wird nie veröffentlicht.' }),
      },
    }),
    profileEn: singleton({
      label: 'Profil (Englisch)',
      path: 'src/data/profile.en',
      format: { data: 'json' },
      schema: {
        location: fields.text({ label: 'Location', description: 'z. B. "Germany"' }),
        roles: list('Roles', 'Role'),
        heroPrefix: fields.text({ label: 'Hero: Anfang der Headline', description: 'z. B. "I design"' }),
        heroWords: list('Hero: wechselnde Wörter', 'Wort'),
        heroSubline: fields.text({ label: 'Hero: Unterzeile' }),
        headline: fields.text({ label: 'Profil: Überschrift' }),
        summary: fields.text({ label: 'Kurzbio', multiline: true, description: 'Erscheint im Hero, in /en/llms.txt und in JSON-LD' }),
        pillars: fields.array(
          fields.object({
            key: fields.select({
              label: 'Säule',
              options: [
                { label: 'Design', value: 'design' },
                { label: 'Strategie', value: 'strategy' },
                { label: 'AI', value: 'ai' },
              ],
              defaultValue: 'design',
            }),
            title: fields.text({ label: 'Titel' }),
            text: fields.text({ label: 'Text', multiline: true }),
            skills: list('Schwerpunkte', 'Schwerpunkt'),
          }),
          { label: 'Drei Säulen', itemLabel: (p) => p.fields.title.value },
        ),
        leadership: fields.array(
          fields.object({
            title: fields.text({ label: 'Satzanfang', description: 'z. B. "I lead"' }),
            text: fields.text({ label: 'Fortsetzung', multiline: true }),
          }),
          { label: 'How I lead teams', itemLabel: (p) => p.fields.title.value },
        ),
        availability: fields.text({ label: 'Verfügbarkeit', description: 'z. B. "Open to new roles and conversations"' }),
        portraitAlts: fields.object(
          {
            profile: fields.text({ label: 'Alt-Text Porträt beim Profil' }),
            career: fields.text({ label: 'Alt-Text Porträt beim Werdegang' }),
            contact: fields.text({ label: 'Alt-Text Porträt beim Kontakt' }),
          },
          { label: 'Porträts', description: 'Nur die Alt-Texte. Die Fotos kommen aus dem deutschen Profil.' },
        ),
        internalNote: fields.text({ label: 'Interne Notiz', multiline: true, description: 'Nur für die Pflege. Wird nie veröffentlicht.' }),
      },
    }),
    legal: singleton({
      label: 'Impressum und Datenschutz',
      path: 'src/data/legal',
      format: { data: 'json' },
      schema: {
        name: fields.text({ label: 'Name' }),
        street: fields.text({ label: 'Straße und Hausnummer' }),
        city: fields.text({ label: 'PLZ und Ort' }),
        email: fields.text({ label: 'E-Mail' }),
        phone: fields.text({ label: 'Telefon (optional)' }),
        hosting: fields.text({ label: 'Hosting-Anbieter', description: 'Steht in der Datenschutzerklärung' }),
        updated: fields.text({ label: 'Stand der Datenschutzerklärung', description: 'z. B. "Dezember 2026"' }),
        analytics: fields.checkbox({
          label: 'Cloudflare Web Analytics aktiv',
          description: 'Erst einschalten, wenn Web Analytics im Cloudflare-Dashboard aktiviert ist. Dann erscheint der passende Absatz in der Datenschutzerklärung.',
          defaultValue: false,
        }),
      },
    }),
  },
  collections: {
    cases: collection({
      label: 'Case Studies',
      slugField: 'title',
      path: 'src/content/cases/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'status'],
      schema: caseFields('de'),
    }),
    casesEn: collection({
      label: 'Case Studies (Englisch)',
      slugField: 'title',
      path: 'src/content/cases-en/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'status'],
      schema: caseFields('en'),
    }),
  },
});
