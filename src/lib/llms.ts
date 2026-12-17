import type { CollectionEntry } from 'astro:content';
import { profile } from '../data/profile';

/** Erzeugt llms.txt-konforme Markdown-Texte (siehe https://llmstxt.org). */
export function caseToMarkdown(entry: CollectionEntry<'cases'>, site: URL) {
  const d = entry.data;
  return [
    `# ${d.title}`,
    '',
    `> ${d.summary}`,
    '',
    `- Kunde: ${d.client}`,
    `- Branche: ${d.industry}`,
    d.period || d.year ? `- Zeitraum: ${d.period || d.year}` : '',
    `- Rolle: ${d.role.join(', ')}`,
    `- Leistungen: ${d.services.join(', ')}`,
    d.tools.length ? `- Tools: ${d.tools.join(', ')}` : '',
    d.aiUsage ? `- AI-Einsatz (${d.aiUsage.level}): ${d.aiUsage.description}` : '',
    `- URL: ${new URL(`/cases/${entry.id}/`, site).href}`,
    d.liveUrl ? `- Live: ${d.liveUrl}` : '',
    '',
    '## Herausforderung',
    '',
    d.challenge,
    '',
    '## Vorgehen',
    '',
    ...d.approach.map((a) => `- ${a}`),
    '',
    d.outcomes.length ? '## Ergebnisse\n\n' + d.outcomes.map((o) => `- ${o.metric}: ${o.value}${o.context ? ` (${o.context})` : ''}`).join('\n') : '',
    '',
    (entry.body ?? '').trim(),
    '',
  ]
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n');
}

export function llmsIndex(cases: CollectionEntry<'cases'>[], site: URL) {
  const u = (p: string) => new URL(p, site).href;
  return [
    `# ${profile.name}`,
    '',
    `> ${profile.roles.join(', ')}. ${profile.summary}`,
    '',
    `Aktuell: ${profile.currentRole} bei ${profile.currentEmployer} (seit ${profile.currentSince}). Designer seit ${profile.designerSince}, AI aktiv seit ${profile.aiActiveSince}.`,
    '',
    `Sprachen: ${profile.languages.join(', ')}. Standort: ${profile.location}. Status: ${profile.availability}.`,
    '',
    '## Schwerpunkte',
    '',
    ...profile.pillars.map((p) => `- ${p.title}: ${p.text} (${p.skills.join(', ')})`),
    '',
    '## Werdegang',
    '',
    ...profile.career.map((c) => `- ${c.period}: ${c.company}${c.role ? `, ${c.role}` : ''}`),
    '',
    profile.cv ? `Lebenslauf (PDF, Download nach Angabe von Name und E-Mail): ${u('/#lebenslauf')}\n` : '',
    '## Wie ich Teams führe',
    '',
    ...profile.leadership.map((l) => `- ${l.title} ${l.text}`),
    '',
    '## Empfehlungen',
    '',
    ...profile.testimonials.map((t) => `- ${t.name}, ${t.role}, ${t.company}${t.lang !== 'de' ? ` (Originalsprache ${t.lang})` : ''}: "${t.quote}"`),
    '',
    '## Case Studies',
    '',
    ...cases.map((c) => `- [${c.data.title}](${u(`/cases/${c.id}.md`)}): ${c.data.summary}`),
    '',
    '## Maschinenlesbare Daten',
    '',
    `- [Profil als JSON](${u('/profile.json')}): Person, Rollen, Skills, Links`,
    `- [Alle Inhalte als ein Dokument](${u('/llms-full.txt')}): Profil und alle Case Studies im Volltext`,
    ...cases.map((c) => `- [${c.data.title} (JSON)](${u(`/cases/${c.id}.json`)})`),
    '',
    '## Optional',
    '',
    `- [Website](${u('/')})`,
    `- [Sitemap](${u('/sitemap-index.xml')})`,
    '',
  ].join('\n');
}
