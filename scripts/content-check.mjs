#!/usr/bin/env node
// Redaktions-Check für das Portfolio. Regeln: siehe CONTENT.md.
//
//   node scripts/content-check.mjs             Profil, Cases und sichtbare Texte prüfen
//   node scripts/content-check.mjs needou      nur bestimmte Cases (Slugs, kommagetrennt)
//   Optionen: --no-fail (Exit-Code immer 0)   --report (schreibt .content-check/report.md)
//
// Blocker = darf so nicht live gehen. Hinweis = prüfen, ggf. bewusst so lassen.
// Der Check ersetzt kein Lesen: Ton, Story und Positionierung beurteilt der
// Subagent `redaktions-pruefer`.

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, basename, extname } from 'node:path';

const CFG = {
  profile: 'src/data/profile.json',
  casesDir: 'src/content/cases',
  // Englische Fassung (unter /en/): gleiche Regeln, plus Abgleich mit dem deutschen Original
  profileEn: 'src/data/profile.en.json',
  casesDirEn: 'src/content/cases-en',
  uiDirs: ['src/components', 'src/pages', 'src/layouts'],
  template: 'docs/case-study-vorlage.md',
  maxSummary: 240,
  longSentence: 30,
  // Felder, die nie geprüft oder ausgegeben werden
  internal: ['internalNote'],
  // Felder im Profil, die keine Prosa sind
  profileSkip: ['links', 'name', 'givenName', 'languages', 'internalNote'],
};

// §0 Was nie erscheinen darf
const FORBIDDEN = [
  { re: /\bunify\b/i, msg: 'Unify ist ein MANN+HUMMEL-Projekt und darf nicht erscheinen.' },
];
const MH = /mann\s*\+\s*hummel/i;

// §1 Arbeitsmarker
const MARKERS = [/\bANNAHME\b/, /\bTODO\b/, /\bFIXME\b/, /\btbd\b/i, /platzhalter/i, /lorem ipsum/i, /\?\?\?/, /\b(folgt|kommt)\s+(noch|später|bald)\b/i, /\bfolgt\.?\s*$/i];

// §3 AI Slop
const SLOP = [
  /leidenschaft/i, /\bpassion/i, /\bnahtlos/i, /innovative[nr]?\s+Lösung/i, /maßgeschneidert/i, /ganzheitlich/i,
  /Synergie/i, /Mehrwert\s+(zu\s+)?schaffen/i, /am Puls der Zeit/i, /nächste[ns]?\s+Level/i, /next.?level/i,
  /revolution(är|ier)/i, /game.?changer/i, /\btauch(e|en)?\s+(jetzt\s+)?ein\b/i, /entfessel/i, /unleash/i,
  /in einer Welt,?\s+in der/i, /nicht nur\b.{1,60}\bsondern\b/i, /cutting.?edge/i, /seamless/i, /Herzblut/i,
  /Potenzial(e)?\s+(entfalten|freisetzen|heben)/i, /state of the art/i, /bahnbrechend/i, /\bauf Augenhöhe\b/i,
  /\bmeine Reise\b|\bdie Reise\b/i, /\bWow\b/i, /\bmagisch/i, /\bdigitale Transformation\b/i,
];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;

// §2 Schreibweisen
const SPELLING = [
  { re: /\bDesign-Systems?\b|\bDesignsystems?\b/, fix: 'Design System' },
  { re: /\bWeb ?[Aa]pps?\b|\bWebapps?\b/, fix: 'Web-App', de: true },
  { re: /Mann\s*\+\s*Hummel|MANN\s+\+\s+HUMMEL|Mann\+Hummel/, fix: 'MANN+HUMMEL' },
  { re: /\bUser Experience Design\b/, fix: 'UX Design (einheitlich)' },
  { re: /\bE-?mail\b(?!-)/, fix: 'E-Mail', de: true },
  { re: /\bKI\b|\bKI-\w+/, fix: 'AI (nie KI, CONTENT.md §2)' },
  { re: /\bA\.I\.|\bArtificial Intelligence\b/, fix: 'AI' },
];
const WORDNUM = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15 };

const args = process.argv.slice(2);
const NO_FAIL = args.includes('--no-fail');
const REPORT = args.includes('--report');
const ONLY = args.find((a) => !a.startsWith('--'))?.split(',');
const YEAR = new Date().getFullYear();

const findings = [];
const add = (level, rule, where, msg, fix) => findings.push({ level, rule, where, msg, fix });

// ---------- Laden ----------
async function loadYaml() {
  for (const mod of ['yaml', 'js-yaml']) {
    try {
      const m = await import(mod);
      return mod === 'yaml' ? (s) => m.parse(s) : (s) => (m.load ?? m.default.load)(s);
    } catch {}
  }
  console.error('Weder "yaml" noch "js-yaml" gefunden. Bitte zuerst npm install ausführen.');
  process.exit(2);
}

function lineOf(fileText, needle) {
  if (!needle) return 0;
  const probe = String(needle).replace(/\s+/g, ' ').trim().slice(0, 40);
  const lines = fileText.split('\n');
  for (let i = 0; i < lines.length; i++) if (lines[i].replace(/\s+/g, ' ').includes(probe.slice(0, 25))) return i + 1;
  return 0;
}

// Sammelt alle Strings eines Objekts mit Pfad
function strings(obj, path = '', out = [], skip = []) {
  if (obj == null) return out;
  if (typeof obj === 'string') { out.push({ path, text: obj }); return out; }
  if (Array.isArray(obj)) { obj.forEach((v, i) => strings(v, `${path}[${i}]`, out, skip)); return out; }
  if (typeof obj === 'object') for (const [k, v] of Object.entries(obj)) if (!skip.includes(k)) strings(v, path ? `${path}.${k}` : k, out, skip);
  return out;
}

const short = (s, n = 90) => { const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

// ---------- Textregeln (für jeden sichtbaren String) ----------
function textRules(text, where, { live, prose, kind, lang = 'de' }) {
  for (const f of FORBIDDEN) if (f.re.test(text)) add('blocker', '§0 Verboten', where, f.msg, 'Entfernen.');

  for (const m of MARKERS) if (m.test(text)) {
    add(live ? 'blocker' : 'hint', '§1 Arbeitsmarker', where, `„${short(text)}“`, live ? 'Echten Inhalt einsetzen oder Case auf draft setzen.' : 'Vor dem Livegang ersetzen.');
    break;
  }

  for (const s of SLOP) { const m = text.match(s); if (m) add('blocker', '§3 AI Slop', where, `Floskel „${m[0]}“ in „${short(text)}“`, 'Konkret sagen, was passiert ist: Zahl, Ergebnis, Handlung.'); }
  if (EMOJI.test(text)) add('blocker', '§3 AI Slop', where, 'Emoji im Text.', 'Entfernen.');
  if (prose && /!(\s|$)/.test(text)) add('hint', '§3 Ton', where, `Ausrufezeichen: „${short(text)}“`, 'Ruhiger Ton, Punkt statt Ausrufezeichen.');
  if (prose && /\s[—–]\s.+\s[—–]\s/.test(text)) add('hint', '§3 Ton', where, 'Gedankenstrich-Einschub als Stilmittel.', 'In zwei Sätze teilen oder Komma.');

  // §2 Stimme
  const sie = lang === 'en' ? null : text.match(/(?<=[a-zäöüß0-9,;:]\s)(Sie|Ihnen|Ihre?[nmrs]?)\b/);
  if (sie) add(prose ? 'blocker' : 'hint', '§2 Du-Ansprache', where, `Sie-Ansprache „${sie[0]}“`, 'Du-Form verwenden.');
  if (kind === 'case' && /\bOnofrios?\b/.test(text)) add('hint', '§2 Ich-Form', where, `Dritte Person: „${short(text)}“`, '„ich“ statt „Onofrio“.');
  for (const s of SPELLING) { if (lang === 'en' && s.de) continue; const m = text.match(s.re); if (m) add('hint', '§2 Schreibweise', where, `„${m[0]}“`, `Einheitlich: ${s.fix}`); }

  // §4 Verständlichkeit
  if (prose) for (const sent of text.split(/(?<=[.!?])\s+/)) {
    const n = sent.split(/\s+/).filter(Boolean).length;
    if (n > CFG.longSentence) add('hint', '§4 Satzlänge', where, `${n} Wörter: „${short(sent, 70)}“`, 'In zwei Sätze teilen.');
  }
  for (const m of text.matchAll(/!\[([^\]]*)\]\(/g)) {
    if (!m[1].trim()) add('blocker', '§4 Alt-Text', where, 'Bild ohne Alt-Text.', 'Beschreiben, was zu sehen ist und warum es zählt.');
    else if (/^(bild|foto|screenshot|grafik)\s+(von|des|der|vom)\b/i.test(m[1])) add('hint', '§4 Alt-Text', where, `Alt-Text beginnt mit „${m[1].split(' ').slice(0, 2).join(' ')}“`, 'Direkt mit dem Inhalt beginnen.');
  }
  for (const m of text.matchAll(/\[([^\]]+)\]\([^)]+\)|<a\b[^>]*>([^<]+)<\/a>/g)) {
    const t = (m[1] ?? m[2] ?? '').trim();
    if (/^(hier|mehr|link|klick(en)?( hier)?|weiterlesen|mehr erfahren|hier klicken|read more|more)$/i.test(t)) add('blocker', '§4 Linktext', where, `Linktext „${t}“ sagt nichts über das Ziel.`, 'Ziel benennen, z. B. „Shop von Little Italy ansehen“.');
  }

  // §5 Dauer statt Jahreszahl
  for (const m of text.matchAll(/(?:seit|über|mehr als)?\s*(\d{1,2}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn)\s+Jahre[n]?\b/gi)) {
    add('hint', '§5 Fakten', where, `Dauer „${m[0].trim()}“ veraltet mit der Zeit.`, 'Jahreszahl statt Dauer („seit 2013“, „seit 2024“) oder aus designerSince/aiActiveSince berechnen lassen.');
  }
}

// ---------- Profil ----------
async function checkProfile(parseYaml, ctx, file = CFG.profile) {
  if (!existsSync(file)) { add('hint', '—', file, 'Profil nicht gefunden.'); return null; }
  const raw = readFileSync(file, 'utf8');
  const p = JSON.parse(raw);
  for (const { path, text } of strings(p, '', [], CFG.profileSkip)) {
    const where = `${file}:${lineOf(raw, text)} (${path})`;
    const prose = /summary|headline|subline|text|availability/i.test(path);
    textRules(text, where, { live: true, prose, kind: 'profile', lang: file === CFG.profileEn ? 'en' : 'de' });
    ctx.allText.push({ where, text });
  }
  // §5 Werdegang
  (p.career ?? []).forEach((c, i) => {
    const where = `${CFG.profile}:${lineOf(raw, `"company": "${c.company}"`)} (career[${i}])`;
    if (!c.role?.trim()) add('hint', '§5 Werdegang', where, `${c.company}: Rolle fehlt, Station wirkt unfertig.`, 'Rolle ergänzen.');
    if (/\d{4}\s*-\s*\d{4}/.test(c.period ?? '')) add('hint', '§2 Schreibweise', where, `Zeitraum „${c.period}“ mit Bindestrich.`, '„2020 – 2023“ mit Halbgeviertstrich.');
  });
  // Säulen-Konsistenz: aktuelle Station
  if (p.career?.[0] && p.currentEmployer && !p.career[0].company.includes(p.currentEmployer)) add('hint', '§5 Fakten', CFG.profile, 'Erste Werdegang-Station ist nicht der aktuelle Arbeitgeber.');
  return p;
}

// ---------- Cases ----------
function splitFrontmatter(txt) {
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { fm: m[1], body: m[2] } : { fm: '', body: txt };
}

async function checkCases(parseYaml, profile, ctx, dir = CFG.casesDir) {
  if (!existsSync(dir)) return {};
  const lang = dir === CFG.casesDirEn ? 'en' : 'de';
  const files = readdirSync(dir).filter((f) => ['.md', '.mdx', '.mdoc'].includes(extname(f)));
  const all = {};
  for (const f of files) {
    const slug = basename(f, extname(f));
    const file = join(dir, f);
    const raw = readFileSync(file, 'utf8');
    const { fm, body } = splitFrontmatter(raw);
    let d;
    try { d = parseYaml(fm) ?? {}; } catch (e) { add('blocker', '—', file, `Frontmatter nicht lesbar: ${e.message}`); continue; }
    all[slug] = { file, raw, d, body };
  }

  for (const [slug, { file, raw, d, body }] of Object.entries(all)) {
    if (ONLY && !ONLY.includes(slug)) continue;
    const live = d.status === 'live';
    const at = (needle, path) => { const l = lineOf(raw, needle); return `${file}${l ? `:${l}` : ''}${path ? ` (${path})` : ''}`; };

    // §0 MANN+HUMMEL-Projekte
    const visible = strings(d, '', [], [...CFG.internal, 'status', 'aiVisible', 'featured', 'related', 'year']);
    if (MH.test(d.client ?? '') || visible.some((v) => MH.test(v.text)) || MH.test(body))
      add('blocker', '§0 Verboten', at(d.client, 'client'), 'Case bezieht sich auf MANN+HUMMEL. Projekte von dort dürfen nicht gezeigt werden (auch nicht als Entwurf im Repo).', 'Case löschen.');

    // Status-Feld
    if (!('status' in d)) add('hint', '§1 Status', file, `Kein status-Feld${'draft' in d ? ' (veraltetes draft: gefunden)' : ''}; Schema setzt draft.`, 'status: draft oder live setzen.');

    // §1 Pflichtfelder für live
    if (live) {
      if (!d.summary?.trim()) add('blocker', '§1 Pflichtfeld', file, 'summary fehlt.');
      if (!d.challenge?.trim()) add('blocker', '§1 Pflichtfeld', file, 'challenge fehlt.');
      if (!Array.isArray(d.approach) || d.approach.length < 2) add('blocker', '§1 Pflichtfeld', at('approach:'), 'Weniger als zwei approach-Schritte.');
      if (!d.year && !d.period) add('hint', '§1 Vollständigkeit', file, 'Weder year noch period: Leser können den Case nicht einordnen.', 'Jahr oder Zeitraum ergänzen.');
      if (!d.outcomes?.length) add('hint', '§1 Vollständigkeit', at('outcomes:'), 'Keine outcomes: Wirkung bleibt Behauptung.', 'Mindestens ein Ergebnis mit Zahl oder beobachtbarer Veränderung.');
      if (d.aiUsage?.level === 'zentral' && !d.aiUsage.description?.trim()) add('blocker', '§1 AI-Einsatz', at('aiUsage:'), 'aiUsage zentral ohne Beschreibung.', 'Was hat die AI gemacht, was hast du entschieden?');
    }
    if ((d.summary ?? '').length > CFG.maxSummary) add('blocker', '§1 Länge', at(d.summary, 'summary'), `summary hat ${d.summary.length} Zeichen (max. ${CFG.maxSummary}).`);
    (d.outcomes ?? []).forEach((o, i) => { if (!o.context) add('hint', '§5 Fakten', at(o.metric, `outcomes[${i}]`), `Kennzahl „${o.metric}: ${o.value}“ ohne Quelle oder Zeitraum.`, 'context ergänzen.'); });

    // §4 AI-generierte Bilder sichtbar kennzeichnen
    const AI_IMG = /\b(generier\w*|generated|runway|midjourney|dall-?e|stable diffusion|firefly|nano banana|ki-bild|ai-bild)\b/i;
    const imgs = [...(d.cover?.image ? [{ ...d.cover, path: 'cover' }] : []), ...(d.gallery ?? []).map((g, i) => ({ ...g, path: `gallery[${i}]` }))];
    for (const im of imgs) {
      const hint = [im.alt, im.caption].filter(Boolean).join(' ');
      if (AI_IMG.test(hint) && !im.aiLabel?.trim())
        add('blocker', '§4 AI-Bild', at(im.image, im.path), `${im.path}: Bild wird als generiert beschrieben, hat aber kein aiLabel.`, 'aiLabel setzen, z. B. „Ladenszene, erstellt mit Runway. Screenshot echt.“.');
    }
    if (AI_IMG.test(d.internalNote ?? '') && imgs.length && !imgs.some((im) => im.aiLabel?.trim()))
      add('blocker', '§4 AI-Bild', at('internalNote:'), 'internalNote erwähnt generierte Bilder, aber kein Bild hat ein aiLabel.', 'Betroffene Bilder mit aiLabel kennzeichnen.');

    // related
    for (const r of d.related ?? []) {
      if (!all[r]) add('blocker', '§1 Verweis', at(r, 'related'), `related: „${r}“ existiert nicht.`);
      else if (live && all[r].d.status !== 'live') add('hint', '§1 Verweis', at(r, 'related'), `Live-Case verweist auf Entwurf „${r}“ (auf der Website unsichtbar).`);
    }

    // §5 Zeitraum vs. Werdegang
    const job = profile?.career?.find((c) => d.client && (d.client.includes(c.company) || c.company.includes(d.client)));
    if (job) {
      const end = job.period.match(/(\d{4})\D*$/)?.[1];
      const start = job.period.match(/(\d{4})/)?.[1];
      if (/^(ab|seit)\b/i.test(d.period ?? '') && end && !/seit/i.test(job.period)) add('hint', '§5 Fakten', at(d.period, 'period'), `„${d.period}“ klingt laufend, im Werdegang endet ${job.company} ${end}.`, `period: „${job.period}“`);
      if (d.year && start && end && (d.year < +start || d.year > +end)) add('hint', '§5 Fakten', at(String(d.year), 'year'), `year ${d.year} liegt außerhalb von ${job.company} (${job.period}).`);
    }

    // Textregeln auf alle sichtbaren Felder + Body
    const proseFields = /summary|challenge|description|approach|context|^body$/;
    for (const { path, text } of visible) {
      const where = at(text, path);
      textRules(text, where, { live, prose: proseFields.test(path), kind: 'case', lang });
      if (live) ctx.allText.push({ where, text });
    }
    const bodyText = body.replace(/<!--[\s\S]*?-->/g, '').trim();
    if (bodyText) {
      const offset = raw.split('\n').length - body.split('\n').length;
      bodyText.split('\n').forEach((line, i) => { if (line.trim()) { textRules(line, `${file}:${offset + i + 1} (Text)`, { live, prose: true, kind: 'case', lang }); if (live) ctx.allText.push({ where: file, text: line }); } });
    }
  }

  // §6 Säulen über featured-Cases
  if (!ONLY) {
    const roles = new Set(Object.values(all).filter((c) => c.d.status === 'live' && c.d.featured).flatMap((c) => c.d.role ?? []));
    const miss = ['Design', 'Strategie', 'AI'].filter((r) => !roles.has(r));
    if (miss.length) add('hint', '§6 Positionierung', dir, `Keine live+featured Case deckt ab: ${miss.join(', ')}.`, 'Einen passenden Case featuren.');
  }
  return all;
}

// ---------- Englische Fassung gegen das deutsche Original ----------
function checkTranslations(de, en) {
  for (const [slug, { file, d }] of Object.entries(en)) {
    if (ONLY && !ONLY.includes(slug)) continue;
    const orig = de[slug];
    if (!orig) { add('blocker', '§7 Übersetzung', file, `Kein deutscher Case „${slug}“. Die englische Fassung braucht denselben Dateinamen.`, 'Datei umbenennen oder löschen.'); continue; }
    if (d.status === 'live' && orig.d.status !== 'live') add('hint', '§7 Übersetzung', file, 'Englisch ist live, der deutsche Case nicht. Die Seite zeigt die Übersetzung erst, wenn das Original live ist.');
    if (d.aiVisible !== false && orig.d.aiVisible === false) add('hint', '§7 Übersetzung', file, 'Deutsch ist für AI gesperrt, die Übersetzung bleibt deshalb auch gesperrt.', 'aiVisible: false auch hier setzen, damit es eindeutig ist.');
    // Fakten, die in beiden Sprachen gleich sein müssen
    for (const k of ['year', 'liveUrl', 'featured']) if ((d[k] ?? null) !== (orig.d[k] ?? null)) add('hint', '§7 Übersetzung', file, `${k} weicht vom Original ab: „${d[k] ?? ''}“ statt „${orig.d[k] ?? ''}“.`);
    const imgs = (x) => [x.cover?.image, ...(x.gallery ?? []).map((g) => g.image)].filter(Boolean).join('|');
    if (imgs(d) !== imgs(orig.d)) add('hint', '§7 Übersetzung', file, 'Bilder weichen vom deutschen Case ab.', 'Gleiche Bilder in gleicher Reihenfolge verwenden.');
    const lbl = (x) => [x.cover, ...(x.gallery ?? [])].map((i) => Boolean(i?.aiLabel?.trim())).join();
    if (lbl(d) !== lbl(orig.d)) add('blocker', '§4 AI-Bild', file, 'AI-Kennzeichnung der Bilder weicht vom deutschen Case ab.', 'Jedes Bild mit aiLabel im Original braucht auch hier ein aiLabel.');
  }
  for (const [slug, { d }] of Object.entries(de)) {
    if (ONLY && !ONLY.includes(slug)) continue;
    if (d.status === 'live' && !en[slug]) add('hint', '§7 Übersetzung', CFG.casesDirEn, `Live-Case „${slug}“ hat keine englische Fassung und fehlt unter /en/.`);
  }
}

// ---------- Sichtbare Texte in Komponenten ----------
function checkUi(ctx) {
  for (const dir of CFG.uiDirs) {
    if (!existsSync(dir)) continue;
    for (const f of walk(dir)) {
      const lines = readFileSync(f, 'utf8').split('\n');
      let inComment = false;
      lines.forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('/*') || t.startsWith('<!--')) inComment = true;
        const skip = inComment || t.startsWith('//') || t.startsWith('*');
        if (t.includes('*/') || t.includes('-->')) inComment = false;
        if (skip || !t) return;
        // nur Textinhalt grob: Strings und Text zwischen Tags
        const texts = [...t.matchAll(/>([^<>{}]{4,})</g), ...t.matchAll(/(["'`])([^"'`]{12,})\1/g)].map((m) => m[2] ?? m[1]).filter((s) => /\s/.test(s) && /[a-zäöü]/.test(s) && !/[{};=]|^\s*[.#]?[a-z-]+(\s[a-z-:/[\]0-9.]+)+\s*$/.test(s));
        for (const s of texts) { textRules(s, `${f}:${i + 1}`, { live: true, prose: false, kind: 'ui' }); ctx.allText.push({ where: `${f}:${i + 1}`, text: s }); }
      });
    }
  }
}
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (['.astro', '.tsx', '.jsx', '.ts'].includes(extname(e.name))) out.push(p);
  }
  return out;
}

// ---------- Gesamtblick ----------
function crossChecks(ctx) {
  // Vorlage aktuell?
  if (existsSync(CFG.template) && /^draft:/m.test(readFileSync(CFG.template, 'utf8'))) add('hint', '§1 Vorlage', CFG.template, 'Vorlage nutzt noch draft: true statt status: draft|live und kennt aiVisible nicht.', 'Vorlage an content.config.ts anpassen.');
}

// ---------- Lauf ----------
const parseYaml = await loadYaml();
const ctx = { allText: [] };
const profile = ONLY ? JSON.parse(readFileSync(CFG.profile, 'utf8')) : await checkProfile(parseYaml, ctx);
if (!ONLY && existsSync(CFG.profileEn)) await checkProfile(parseYaml, ctx, CFG.profileEn);
const casesDe = await checkCases(parseYaml, profile, ctx);
const casesEn = await checkCases(parseYaml, profile, ctx, CFG.casesDirEn);
checkTranslations(casesDe, casesEn);
if (!ONLY) { checkUi(ctx); crossChecks(ctx); }

// Duplikate zusammenfassen
const seen = new Set();
const out = findings.filter((f) => { const k = `${f.level}|${f.rule}|${f.where}|${f.msg}`; if (seen.has(k)) return false; seen.add(k); return true; });
const blockers = out.filter((f) => f.level === 'blocker');
const hints = out.filter((f) => f.level === 'hint');

const fmt = (f) => `- [${f.rule}] ${f.where}\n  ${f.msg}${f.fix ? `\n  Fix: ${f.fix}` : ''}`;
const text = [
  `# Redaktions-Check (${new Date().toISOString().slice(0, 10)})`,
  `${blockers.length} Blocker, ${hints.length} Hinweise. Regeln: CONTENT.md`,
  '', '## Blocker', blockers.length ? blockers.map(fmt).join('\n') : '- keine',
  '', '## Hinweise', hints.length ? hints.map(fmt).join('\n') : '- keine', '',
].join('\n');
console.log(text);
if (REPORT) { mkdirSync('.content-check', { recursive: true }); writeFileSync('.content-check/report.md', text); }
process.exit(blockers.length && !NO_FAIL ? 1 : 0);
