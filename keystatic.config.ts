import { collection, config, fields, singleton } from '@keystatic/core';

/**
 * CMS-Konfiguration (Keystatic). Admin im Dev-Server unter /keystatic.
 * Alle Inhalte bleiben Dateien im Repo: Profil in src/data/profile.json, Cases in src/content/cases/*.md.
 * Neue Felder immer hier UND im Zod-Schema in src/content.config.ts ergänzen.
 * Neuer Inhaltstyp: neue collection() hier plus defineCollection() dort.
 */
const list = (label: string, item = 'Eintrag') =>
  fields.array(fields.text({ label: item }), { label, itemLabel: (p) => p.value || item });

export default config({
  storage: { kind: 'local' },
  ui: {
    brand: { name: 'Portfolio Onofrio' },
    navigation: { Inhalte: ['profile', 'cases'] },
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
        career: fields.array(
          fields.object({
            period: fields.text({ label: 'Zeitraum', description: 'z. B. "2017 – 2020" oder "seit 2025"' }),
            company: fields.text({ label: 'Firma' }),
            role: fields.text({ label: 'Rolle' }),
          }),
          { label: 'Werdegang', itemLabel: (p) => `${p.fields.period.value} · ${p.fields.company.value}` },
        ),
        links: fields.object(
          {
            email: fields.text({ label: 'E-Mail' }),
            linkedin: fields.text({ label: 'LinkedIn-URL' }),
            github: fields.text({ label: 'GitHub-URL' }),
          },
          { label: 'Links' },
        ),
        availability: fields.text({ label: 'Verfügbarkeit', description: 'z. B. "Offen für neue Rollen und Gespräche"' }),
        internalNote: fields.text({ label: 'Interne Notiz', multiline: true, description: 'Nur für die Pflege. Wird nie veröffentlicht.' }),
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
      schema: {
        title: fields.slug({
          name: { label: 'Titel' },
          slug: { label: 'Adresse', description: 'Teil der URL: /cases/<adresse>/' },
        }),
        status: fields.select({
          label: 'Status',
          description: 'Entwurf ist nur lokal sichtbar',
          options: [
            { label: 'Entwurf', value: 'draft' },
            { label: 'Live', value: 'live' },
          ],
          defaultValue: 'draft',
        }),
        aiVisible: fields.checkbox({
          label: 'Für KI sichtbar',
          description: 'Nimmt den Case in llms.txt, die JSON-Endpunkte und den Chat auf',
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
          { label: 'KI-Einsatz' },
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
        related: fields.multiRelationship({ label: 'Verwandte Cases', collection: 'cases' }),
        internalNote: fields.text({ label: 'Interne Notiz', multiline: true, description: 'Nur für die Pflege. Wird nie veröffentlicht.' }),
        content: fields.markdoc({
          label: 'Freitext',
          extension: 'md',
          description: 'Ergänzt Herausforderung und Vorgehen, z. B. Gestaltung, AI im Prozess, Wirkung, Learnings',
        }),
      },
    }),
  },
});
