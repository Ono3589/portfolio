import { getProfile } from '../data/profile';
import { localePath, t, type Lang } from '../i18n/ui';
import type { CaseEntry } from './cases';

/** Erzeugt llms.txt-konforme Markdown-Texte (siehe https://llmstxt.org), auf Deutsch oder Englisch. */
export function caseToMarkdown(entry: CaseEntry, site: URL, lang: Lang = 'de') {
  const d = entry.data;
  const s = t(lang);
  return [
    `# ${d.title}`,
    '',
    `> ${d.summary}`,
    '',
    `- ${s.md.client}: ${d.client}`,
    `- ${s.md.industry}: ${d.industry}`,
    d.period || d.year ? `- ${s.md.period}: ${d.period || d.year}` : '',
    `- ${s.md.role}: ${d.role.map((r) => s.roleLabels[r] ?? r).join(', ')}`,
    `- ${s.md.services}: ${d.services.join(', ')}`,
    d.tools.length ? `- Tools: ${d.tools.join(', ')}` : '',
    d.aiUsage ? `- ${s.md.aiUsage} (${s.aiLevel[d.aiUsage.level] ?? d.aiUsage.level}): ${d.aiUsage.description}` : '',
    `- URL: ${new URL(localePath(lang, `/cases/${entry.id}/`), site).href}`,
    d.liveUrl ? `- Live: ${d.liveUrl}` : '',
    '',
    `## ${s.challenge}`,
    '',
    d.challenge,
    '',
    `## ${s.approach}`,
    '',
    ...d.approach.map((a) => `- ${a}`),
    '',
    d.outcomes.length ? `## ${s.outcomes}\n\n` + d.outcomes.map((o) => `- ${o.metric}: ${o.value}${o.context ? ` (${o.context})` : ''}`).join('\n') : '',
    '',
    (entry.body ?? '').trim(),
    '',
  ]
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n');
}

export function llmsIndex(cases: CaseEntry[], site: URL, lang: Lang = 'de') {
  const profile = getProfile(lang);
  const s = t(lang).md;
  const u = (p: string) => new URL(p, site).href;
  const lp = (p: string) => u(localePath(lang, p));
  const other: Lang = lang === 'de' ? 'en' : 'de';
  return [
    `# ${profile.name}`,
    '',
    `> ${profile.roles.join(', ')}. ${profile.summary}`,
    '',
    `${s.current(profile.currentRole, profile.currentEmployer, profile.currentSince)} ${s.since(profile.designerSince, profile.aiActiveSince)}`,
    '',
    s.meta(profile.languages.join(', '), profile.location, profile.availability),
    '',
    `## ${s.focus}`,
    '',
    ...profile.pillars.map((p) => `- ${p.title}: ${p.text} (${p.skills.join(', ')})`),
    '',
    `## ${s.career}`,
    '',
    ...profile.career.map((c) => `- ${c.period}: ${c.company}${c.role ? `, ${c.role}` : ''}`),
    '',
    profile.cv ? `${s.cv}: ${u(profile.cv)}\n` : '',
    `## ${s.leadership}`,
    '',
    ...profile.leadership.map((l) => `- ${l.title} ${l.text}`),
    '',
    `## ${s.testimonials}`,
    '',
    ...profile.testimonials.map((tm) => `- ${tm.name}, ${tm.role}, ${tm.company}${tm.lang !== lang ? ` (${s.originalLang} ${tm.lang})` : ''}: "${tm.quote}"`),
    '',
    `## ${s.cases}`,
    '',
    ...cases.map((c) => `- [${c.data.title}](${lp(`/cases/${c.id}.md`)}): ${c.data.summary}`),
    '',
    `## ${s.data}`,
    '',
    `- [${s.profileJson}](${lp('/profile.json')}): ${s.profileJsonDesc}`,
    `- [${s.full}](${lp('/llms-full.txt')}): ${s.fullDesc}`,
    ...cases.map((c) => `- [${c.data.title} (JSON)](${lp(`/cases/${c.id}.json`)})`),
    '',
    `## ${s.optional}`,
    '',
    `- [${s.website}](${lp('/')})`,
    `- [${s.otherLang}](${u(localePath(other, '/llms.txt'))})`,
    `- [Sitemap](${u('/sitemap-index.xml')})`,
    '',
  ].join('\n');
}
