import { defineCollection, reference, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Maschinenlesbare Case-Study-Vorlage.
 * Das Schema ist bewusst an schema.org/CreativeWork angelehnt, damit
 * dieselben Felder in JSON-LD, /cases/<slug>.json und llms.txt landen.
 * Gepflegt wird im CMS (keystatic.config.ts). Beide Schemas müssen dieselben Felder kennen.
 * Leere Felder schreibt das CMS als null, deshalb sind optionale Felder nullish.
 */
const caseSchema = ({ image }: SchemaContext) => z.object({
    title: z.string(),
    summary: z.string().max(240),
    client: z.string(),
    industry: z.string(),
    /** draft: nur lokal sichtbar. live: auf der Website. */
    status: z.enum(['draft', 'live']).default('draft'),
    /** false: Case erscheint nicht in llms.txt, JSON-Endpunkten und im Chat (z. B. für vertrauliche Projekte). */
    aiVisible: z.boolean().default(true),
    year: z.number().int().nullish(),
    period: z.string().nullish(),
    liveUrl: z.url().nullish().or(z.literal('')),
    role: z.array(z.enum(['Design', 'Strategie', 'AI'])).min(1),
    services: z.array(z.string()),
    tools: z.array(z.string()).default([]),
    aiUsage: z
      .object({
        level: z.enum(['keine', 'unterstützend', 'zentral']),
        description: z.string(),
        models: z.array(z.string()).default([]),
      })
      .optional()
      // Im CMS existiert das Objekt immer. "keine" ohne Beschreibung heißt: kein KI-Einsatz angeben.
      .transform((a) => (a && a.level === 'keine' && !a.description ? undefined : a)),
    challenge: z.string(),
    approach: z.array(z.string()).min(1),
    outcomes: z
      .array(z.object({ metric: z.string(), value: z.string(), context: z.string().optional() }))
      .default([]),
    /**
     * Titelbild: auf der Case-Karte und oben auf der Case-Seite. Bilder nur zuschneiden, nie inhaltlich verändern.
     * aiLabel: Pflicht, sobald ein Bild ganz oder teilweise mit AI generiert ist (CONTENT.md §4).
     * Der Text erscheint sichtbar am Bild, z. B. „Ladenszene, erstellt mit Runway. Screenshot echt.“ (Präfix „AI-generiert:“ kommt automatisch).
     */
    cover: z
      .object({ image: image().nullish(), alt: z.string().nullish(), aiLabel: z.string().nullish() })
      .nullish()
      // Im CMS existiert das Objekt immer. Ohne Bild gilt: kein Titelbild.
      .transform((c) => (c?.image ? { image: c.image, alt: c.alt ?? '', aiLabel: c.aiLabel?.trim() || undefined } : undefined))
      .refine((c) => !c || c.alt.length >= 10, 'Titelbild braucht einen Alt-Text (mind. 10 Zeichen)'),
    /** Bildstrecke unter dem Vorgehen. */
    gallery: z
      .array(
        z.object({
          image: image(),
          alt: z.string().min(10),
          caption: z.string().nullish(),
          aiLabel: z.string().nullish().transform((v) => v?.trim() || undefined),
        }),
      )
      .default([]),
    featured: z.boolean().default(false),
    related: z.array(reference('cases')).default([]),
    /** Nur für die Pflege. Wird nie ausgegeben. */
    internalNote: z.string().nullish(),
  });

const cases = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/cases' }),
  schema: caseSchema,
});

/**
 * Englische Fassung der Cases (unter /en/cases/<slug>/). Gleiches Schema, gleicher Dateiname wie der deutsche Case.
 * Die Feldwerte für role und aiUsage.level bleiben die deutschen Schlüssel, übersetzt wird bei der Ausgabe (src/i18n/ui.ts).
 * Sichtbar nur, wenn der deutsche Case auch live ist; für AI nur, wenn beide aiVisible sind (src/lib/cases.ts).
 */
const casesEn = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/cases-en' }),
  schema: caseSchema,
});

export const collections = { cases, casesEn };
