#!/usr/bin/env node
// Baut den Lebenslauf als PDF im Design der Seite (helles Theme, Lime als einziger Akzent).
// Quelle: src/data/profile.json (Name, Links, Porträt) + src/data/cv.json (Stationen, Ausbildung, Skills).
// Aufruf: npm run cv            -> beide Sprachen: public/files/lebenslauf-onofrio-di-franco.pdf + cv-onofrio-di-franco-en.pdf
//         npm run cv -- --lang en -> nur Englisch (Daten aus src/data/cv.en.json)
//         npm run cv -- --out x.pdf --private private.json
//         Bewerbungsfassung: npm run cv -- --lang de --out x.pdf --private private.json (inkl. "points" aus private.json)
//         private.json (nie committen, das Repo ist öffentlich):
//           { "phone": "...", "address": "...", "birth": "...", "email": "...",
//             "points": { "MANN+HUMMEL": ["zusätzlicher Punkt, z. B. Budget"] } }
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const L = {
  de: { data: 'cv.json', file: 'lebenslauf-onofrio-di-franco.pdf', doc: 'Lebenslauf', at: 'bei', exp: 'Berufserfahrung', cont: 'Berufserfahrung, Fortsetzung', edu: 'Ausbildung', skills: 'Fähigkeiten', langs: 'Sprachen', email: 'E-Mail', phone: 'Telefon', address: 'Adresse', birth: 'Geboren', footer: 'Alle Cases und Projekte:' },
  en: { data: 'cv.en.json', file: 'cv-onofrio-di-franco-en.pdf', doc: 'CV', at: 'at', exp: 'Experience', cont: 'Experience, continued', edu: 'Education', skills: 'Skills', langs: 'Languages', email: 'Email', phone: 'Phone', address: 'Address', birth: 'Born', footer: 'All cases and projects:' },
};
const langs = opt('--lang') ? [opt('--lang')] : Object.keys(L);
if (opt('--out') && langs.length > 1) throw new Error('--out nur zusammen mit --lang');
const priv = opt('--private') ? JSON.parse(readFileSync(resolve(opt('--private')), 'utf8')) : {};

const profile = JSON.parse(readFileSync(resolve(root, 'src/data/profile.json'), 'utf8'));

const b64 = (p) => readFileSync(resolve(root, p)).toString('base64');
const font = (pkg, file) => b64(`node_modules/@fontsource-variable/${pkg}/files/${file}`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Logo: Oktopus-Silhouette aus dem Favicon (Lime-Kreis, dunkle Figur)
const mark = readFileSync(resolve(root, 'public/favicon.svg'), 'utf8').replace('<svg ', '<svg aria-hidden="true" class="mark" ');
const portrait = profile.portraits?.profile;
const photo = portrait ? `data:image/jpeg;base64,${b64(portrait.image.replace(/^\//, ''))}` : '';

const site = 'www.odifranco.de';
const render = (lang, t, cv) => {
const contact = [
  [t.email, priv.email ?? profile.links.email, `mailto:${priv.email ?? profile.links.email}`],
  ['Portfolio', site, `https://${site}`],
  ['LinkedIn', 'onofrio-di-franco', profile.links.linkedin],
  priv.phone && [t.phone, priv.phone, `tel:${priv.phone.replace(/\s/g, '')}`],
  priv.address && [t.address, priv.address],
  priv.birth && [t.birth, priv.birth],
].filter(Boolean);

// Zusätzliche Punkte (z. B. Budget) nur in der Bewerbungsfassung: private.json "points" je Firma
const pts = (s) => [...(s.points ?? []), ...(priv.points?.[s.company] ?? [])];
const station = (s) => `
  <li class="station">
    <p class="period">${esc(s.period)}</p>
    <div>
      <div class="head"><h3>${esc(s.company)}</h3><p class="role">${esc(s.role)}</p></div>
      ${pts(s).length ? `<ul>${pts(s).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    </div>
  </li>`;

const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8">
<title>${t.doc} ${esc(profile.name)}</title>
<style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${font('inter', 'inter-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: Grotesk; src: url(data:font/woff2;base64,${font('space-grotesk', 'space-grotesk-latin-wght-normal.woff2')}) format('woff2'); font-weight: 300 700; }
:root { --ink: #f6f5f0; --line: #dedcd3; --paper: #0a0a0d; --mute: #5c5a63; --lime: #c6ff3d; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { background: var(--ink); color: var(--paper); font: 400 9pt/1.5 Inter, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 210mm; min-height: 297mm; padding: 16mm 16mm 14mm; }
h1, h2, h3 { font-family: Grotesk, sans-serif; letter-spacing: -0.01em; }
a { color: inherit; text-decoration: none; }
header { display: grid; grid-template-columns: 1fr 34mm; gap: 10mm; align-items: end; padding-bottom: 8mm; border-bottom: 1px solid var(--line); }
.brand { margin-bottom: 9mm; }
.mark { width: 7mm; height: 7mm; }
h1 { font-size: 30pt; line-height: 1.02; font-weight: 600; }
.title { font: 500 11pt Grotesk, sans-serif; margin-top: 2.5mm; }
.intro { max-width: 112mm; margin-top: 3mm; }
.photo { width: 34mm; height: 42mm; border-radius: 3mm; overflow: hidden; }
.photo img { width: 100%; height: 100%; object-fit: cover; object-position: ${portrait?.position ?? '50% 50%'}; }
.contact { display: flex; flex-wrap: wrap; gap: 1.5mm 7mm; padding: 4mm 0; border-bottom: 1px solid var(--line); font-size: 8pt; }
.contact dt { color: var(--mute); display: inline; margin-right: 1.5mm; }
.contact dd { display: inline; font-weight: 500; }
section { margin-top: 7mm; }
h2 { font-size: 13pt; font-weight: 600; margin-bottom: 2mm; }
ol, ul { list-style: none; }
.station { display: grid; grid-template-columns: 38mm 1fr; gap: 6mm; padding: 3mm 0; border-top: 1px solid var(--line); break-inside: avoid; }
.period { color: var(--mute); font-size: 8pt; padding-top: 0.6mm; }
h3 { font-size: 11pt; font-weight: 600; }
.head { display: flex; flex-wrap: wrap; gap: 0 2.5mm; align-items: baseline; }
.role { font: 400 9pt Inter, sans-serif; color: var(--mute); }
.station ul { margin-top: 1mm; }
.station ul li { position: relative; padding-left: 3.5mm; }
.station ul li::before { content: ''; position: absolute; left: 0; top: 0.62em; width: 1.4mm; height: 1.4mm; border-radius: 50%; background: var(--paper); }
.cols { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6mm; border-top: 1px solid var(--line); padding-top: 3mm; }
.cols h3 { font-size: 9pt; margin-bottom: 1mm; }
.cols li { margin-bottom: 0.8mm; }
.lang { display: flex; flex-wrap: wrap; gap: 2mm 8mm; border-top: 1px solid var(--line); padding-top: 3mm; }
.lang > span { font-weight: 500; }
.lang span span { color: var(--mute); font-weight: 400; }
.break { break-before: page; }
footer { margin-top: 8mm; font-size: 8pt; color: var(--mute); }
footer a { color: var(--paper); font-weight: 500; }
</style></head>
<body>
<main>
<div class="page">
  <header>
    <div>
      <p class="brand">${mark}</p>
      <h1>${esc(profile.name)}</h1>
      <p class="title">${esc(cv.title)} ${t.at} ${esc(profile.currentEmployer)}</p>
      <p class="intro">${esc(cv.intro)}</p>
    </div>
    ${photo ? `<div class="photo"><img src="${photo}" alt="${esc(portrait.alt)}"></div>` : ''}
  </header>
  <dl class="contact">${contact.map(([k, v, href]) => `<div><dt>${k}</dt><dd>${href ? `<a href="${esc(href)}">${esc(v)}</a>` : esc(v)}</dd></div>`).join('')}</dl>

  <section aria-labelledby="t-exp">
    <h2 id="t-exp">${t.exp}</h2>
    <ol>${cv.experience.slice(0, cv.pageOne).map(station).join('')}</ol>
  </section>
</div>
<div class="page break">
  <section aria-label="${t.cont}" style="margin-top:0">
    <ol>${cv.experience.slice(cv.pageOne).map(station).join('')}</ol>
  </section>
  <section aria-labelledby="t-edu">
    <h2 id="t-edu">${t.edu}</h2>
    <ol>${cv.education.map((e) => `
      <li class="station">
        <p class="period">${esc(e.period)}</p>
        <div><h3>${esc(e.school)}</h3><p>${esc(e.degree)}</p><p class="period">${esc(e.note)}</p></div>
      </li>`).join('')}</ol>
  </section>
  <section aria-labelledby="t-skills">
    <h2 id="t-skills">${t.skills}</h2>
    <div class="cols">${cv.skills.map((g) => `<div><h3>${esc(g.title)}</h3><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
  </section>
  <section aria-labelledby="t-lang">
    <h2 id="t-lang">${t.langs}</h2>
    <p class="lang">${cv.languages.map((l) => `<span>${esc(l.name)} <span>${esc(l.level)}</span></span>`).join('')}</p>
  </section>
  <footer>${t.footer} <a href="https://${site}">${site}</a></footer>
</div>
</main>
</body></html>`;
return html;
};

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const browser = await chromium.launch();
for (const lang of langs) {
  const t = L[lang];
  const cv = JSON.parse(readFileSync(resolve(root, 'src/data', t.data), 'utf8'));
  const out = resolve(root, opt('--out') ?? `public/files/${t.file}`);
  const html = render(lang, t, cv);
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(out), { recursive: true });
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
  await page.close();
  if (args.includes('--html')) writeFileSync(out.replace(/\.pdf$/, '.html'), html);
  const pages = (readFileSync(out, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  if (pages !== 2) { console.error(`${out}: ${pages} Seiten statt 2. pageOne in ${t.data} anpassen.`); process.exitCode = 1; }
  console.log(`Geschrieben: ${out}`);
}
await browser.close();
