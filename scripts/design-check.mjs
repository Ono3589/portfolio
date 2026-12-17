#!/usr/bin/env node
// Design-Check für das Portfolio. Regeln: siehe DESIGN.md.
//
//   npm run design:check                               statische Prüfung von src/
//   npm run design:check -- --url http://localhost:4321  zusätzlich Screenshots + Browser-Messungen
//   Optionen: --routes /,/cases/little-italy/   --no-fail (Exit-Code immer 0)
//
// Ergebnis: Konsole + .design-check/report.md (+ PNGs bei --url).
// Blocker = Regel aus DESIGN.md verletzt. Hinweis = prüfen, ggf. begründen.

import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createRequire } from 'node:module';

// ---------- Konfiguration (an DESIGN.md gekoppelt) ----------
const CFG = {
  srcDir: 'src',
  tokenFile: 'src/styles/global.css', // einzige Datei, in der Farbwerte und Fonts definiert werden dürfen
  exts: ['.astro', '.tsx', '.ts', '.jsx', '.js', '.css', '.md', '.mdx'],
  accent: ['#c6ff3d'], // --color-lime (im hellen Theme ist --color-lime-fg neutral)
  themes: ['light', 'dark'], // hell = Standard ohne Attribut, dunkel = html[data-theme="dark"]
  allowedFontFamilies: ['space grotesk', 'inter', 'mono', 'ui-monospace', 'sfmono', 'menlo', 'consolas', 'courier'],
  maxFontSizesPerViewport: 4,
  maxAccentElementsPerViewport: 2,
  maxTransitionMs: 500,
  maxIntroMs: 900,
  minTapTarget: 44,
  forbiddenContent: [/\bunify\b/i],
  slopPhrases: [/leidenschaftlich/i, /innovative[nr]? Lösung/i, /\bnahtlos/i, /maßgeschneidert/i, /ganzheitlich/i, /Synergie/i, /Mehrwert (zu )?schaffen/i, /am Puls der Zeit/i, /nächste[ns]? Level/i, /revolution(är|ier)/i, /game.?changer/i, /tauche? (jetzt )?ein/i, /entfessel/i, /in einer Welt,? in der/i, /nicht nur .{1,40}, sondern/i, /cutting.?edge/i, /next.?level/i, /unleash/i, /seamless/i],
  emoji: /[\u{1F300}-\u{1FAFF}\u{2728}\u{2B50}\u{1F680}]/u,
  placeholder: [/platzhalter/i, /lorem ipsum/i, /\bTODO\b/],
  viewports: { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } },
  outDir: '.design-check',
};

const args = process.argv.slice(2);
const argVal = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const URL_BASE = argVal('--url');
const ROUTES = argVal('--routes')?.split(',');
const NO_FAIL = args.includes('--no-fail');

const findings = []; // {level:'blocker'|'hint', rule, where, msg}
const add = (level, rule, where, msg) => findings.push({ level, rule, where, msg });

// ---------- Statische Prüfung ----------
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (CFG.exts.includes(extname(name))) out.push(p);
  }
  return out;
}

function staticCheck() {
  const files = walk(CFG.srcDir);
  if (!files.length) { add('hint', '—', CFG.srcDir, 'Kein src/ gefunden, statische Prüfung übersprungen.'); return; }
  let reducedMotionFound = false;
  const isDraft = (txt) => /^---[\s\S]*?\bdraft:\s*true[\s\S]*?---/m.test(txt);

  for (const f of files) {
    const rel = relative('.', f).replaceAll('\\', '/');
    const txt = readFileSync(f, 'utf8');
    const isToken = rel === CFG.tokenFile;
    const isContent = rel.startsWith('src/content/');
    if (/prefers-reduced-motion|useReducedMotion|reducedMotion\s*[:=]/.test(txt)) reducedMotionFound = true;

    txt.split('\n').forEach((line, i) => {
      const at = `${rel}:${i + 1}`;
      const code = line.trim();
      if (!code || code.startsWith('//') || code.startsWith('*')) return;

      if (!isToken && !isContent) {
        // §2 Farben nur über Tokens
        if (/(^|[^&\w])#[0-9a-fA-F]{3,8}\b/.test(line) && /color|fill|stroke|background|bg-|text-|border|#[0-9a-fA-F]{6}\b/.test(line) && !/href=|url\(#|#[a-z-]+["'`]/.test(line))
          add('blocker', '§2 Farbe', at, `Farbwert im Code statt Token: ${code.slice(0, 100)}`);
        if (/\b(rgba?|hsla?|oklch)\(\s*\d/.test(line) && !/var\(--/.test(line))
          add('blocker', '§2 Farbe', at, `Farbfunktion statt Token: ${code.slice(0, 100)}`);
        // §3 Fonts nur im Token-File
        if (/font-family\s*:/.test(line) && !/var\(--font/.test(line))
          add('blocker', '§3 Typo', at, 'font-family außerhalb der Token-Datei.');
      }
      // §2 Nur Lime: keine weiteren Akzent-Tokens (auch nicht im Frontmatter accent:)
      if (/\b(violet|coral)\b|--accent\b|^accent\s*:/.test(line) && !(isToken && /^\s*--color-(violet|coral)/.test(line)))
        add('blocker', '§2 Akzent', at, `Zweiter Akzent (nur Lime erlaubt): ${code.slice(0, 100)}`);
      if (isToken && /^\s*--color-(violet|coral)/.test(line)) add('hint', '§2 Akzent', at, 'Ungenutzter Akzent-Token: entfernen.');
      // §1a Kein AI Slop
      if (CFG.emoji.test(line)) add('blocker', '§1a AI Slop', at, `Emoji: ${code.slice(0, 80)}`);
      if (!isContent) {
        if (/<mark\b|accent-mark|\bhighlight\b|(?<![\w-])(bg|from|via|to)-lime[^\s"'`]*\s[^"'`]*\b(inline|px-[01]|box-decoration)/.test(line)) add('blocker', '§1a AI Slop', at, `Textmarker-Highlight: ${code.slice(0, 90)}`);
        if (/(?<![\w:-])(underline|decoration-(?!none)[\w/-]+|underline-offset-\w+)(?![\w-])/.test(line.replace(/\b(hover|focus|focus-visible):\S+/g, ''))) add('blocker', '§1a AI Slop', at, `Unterstreichung: ${code.slice(0, 90)}`);
        if (/text-decoration(-line)?\s*:\s*underline/.test(line) && !/:hover|:focus/.test(line)) add('blocker', '§1a AI Slop', at, 'text-decoration: underline.');
        if (/bg-clip-text|background-clip\s*:\s*text/.test(line)) add('blocker', '§1a AI Slop', at, 'Gradient-Text.');
        if (/text-shadow\s*:(?!\s*none)|(?<![\w-])text-shadow-|drop-shadow-\[0_0/.test(line)) add('blocker', '§1a AI Slop', at, 'Text-Glow/Schatten.');
      }
      if (isContent || /\.astro$|\.tsx$/.test(rel)) for (const rx of CFG.slopPhrases) if (rx.test(line)) add('blocker', '§1a AI Slop', at, `Floskel ${rx}: konkret formulieren.`);
      if (isContent) return;
      if (/(?<![\w-])text-lime(?![\w-])/.test(line)) add('blocker', '§2 Akzent', at, 'text-lime direkt: text-lime-fg nutzen (AA in beiden Themes).');
      if (/(?<![\w-])bg-lime(?![\w/-])/.test(line) && /\btext-(?!on-lime)[a-z]+/.test(line) && !/text-on-lime/.test(line)) add('blocker', '§0 A11y', at, 'Text auf bg-lime muss text-on-lime sein.');
      // §0 Barrierefreiheit (statisch)
      if (/outline-none|outline:\s*(none|0)\b/.test(line) && !/focus-visible|ring|outline-\d|outline-\[|outline-(lime|accent)/.test(line))
        add('blocker', '§0 A11y', at, 'Outline entfernt ohne sichtbaren Fokus-Ersatz (2.4.7).');
      if (/<img\b(?![^>]*\balt=)/.test(line)) add('blocker', '§0 A11y', at, '<img> ohne alt (1.1.1).');
      if (/<html\b(?![^>]*\blang=)/.test(line)) add('blocker', '§0 A11y', at, '<html> ohne lang (3.1.1).');
      if (/tabindex=["'{]?\s*[1-9]/i.test(line)) add('blocker', '§0 A11y', at, 'Positiver tabindex stört die Tab-Reihenfolge (2.4.3).');
      if (/<video\b(?![^>]*\bmuted)[^>]*\bautoplay/i.test(line)) add('blocker', '§0 A11y', at, 'Autoplay-Video mit Ton (1.4.2).');
      if (/<(div|span)\b[^>]*\bon(Click|click)\b/.test(line)) add('blocker', '§0 A11y', at, 'Klick-Handler auf div/span: <button> oder <a> nutzen (2.1.1).');
      if (/>\s*(hier( klicken)?|mehr|click here)\s*</i.test(line)) add('hint', '§0 A11y', at, 'Linktext ohne Ziel (2.4.4).');

      // Tailwind Arbitrary Values
      for (const m of line.matchAll(/\b([a-z]+(?:-[a-z]+)*)-\[([^\]\s]+)\]/g)) {
        const [whole, util, val] = m;
        if (/^(bg|text|border|fill|stroke|from|via|to|ring|outline|decoration|shadow)$/.test(util) && /#|rgb|hsl|oklch/.test(val))
          add('blocker', '§2 Farbe', at, `Arbitrary Color ${whole}`);
        else if (/^(m|mt|mb|ml|mr|mx|my|p|pt|pb|pl|pr|px|py|gap|gap-x|gap-y|space-x|space-y|top|left|right|bottom|inset)$/.test(util) && /px|rem/.test(val))
          add('hint', '§4 Abstand', at, `Arbitrary-Abstand ${whole}: Wert aus der 4-px-Skala nutzen.`);
        else if (util === 'text' && /px|rem|clamp/.test(val))
          add('hint', '§3 Typo', at, `Freie Schriftgröße ${whole}: Wert aus der Typo-Skala nutzen oder als Token anlegen.`);
        else if (util === 'duration' && parseInt(val) > CFG.maxTransitionMs)
          add('hint', '§6 Bewegung', at, `${whole} länger als ${CFG.maxTransitionMs} ms.`);
      }
      // §5 Form: keine Schatten / Glas
      for (const m of line.matchAll(/(?<![\w-])(shadow-(?:sm|md|lg|xl|2xl|inner)|shadow(?=["'\s])|drop-shadow(?:-\w+)?)/g))
        add('blocker', '§5 Form', at, `${m[1]}: keine Schatten/Glas-Effekte.`);
      if (/(?<![\w-])backdrop-blur/.test(line) && !/<header|nav/.test(line)) add('hint', '§2 Glas', at, 'Blur nur für die Sticky-Nav erlaubt.');
      if (/box-shadow\s*:/.test(line) && !/none/.test(line)) add('blocker', '§5 Form', at, 'box-shadow: keine Schatten.');
      if (/backdrop-filter\s*:/.test(line)) add('hint', '§1 Modern', at, 'backdrop-filter: Glassmorphism vermeiden (Ausnahme: Sticky-Nav, begründen).');
      // §3 Gewichte
      if (/\bfont-(extrabold|black)\b|font-weight\s*:\s*(800|900)/.test(line)) add('blocker', '§3 Typo', at, 'Gewicht 800/900 nicht erlaubt.');
      if (/\bfont-bold\b|font-weight\s*:\s*700/.test(line)) add('hint', '§3 Typo', at, 'Gewicht 700: Skala sieht max. 600 vor.');
      // §6 Bewegung
      for (const m of line.matchAll(/\bduration-(\d+)\b/g))
        if (+m[1] > CFG.maxTransitionMs) add('hint', '§6 Bewegung', at, `duration-${m[1]} > ${CFG.maxTransitionMs} ms.`);
      for (const m of line.matchAll(/\bduration\s*:\s*([\d.]+)/g)) {
        const v = parseFloat(m[1]); const ms = v < 20 ? v * 1000 : v; // Motion nutzt Sekunden
        if (ms > CFG.maxIntroMs) add('blocker', '§6 Bewegung', at, `Animation ${ms} ms > ${CFG.maxIntroMs} ms.`);
      }
      if (/type\s*:\s*["']spring["']/.test(line) && /bounce\s*:\s*0?\.[1-9]|bounce\s*:\s*[1-9]/.test(line)) add('blocker', '§6 Bewegung', at, 'Bounce-Spring: kein Bounce.');
      if (/\b(animate|initial|whileInView|transition)\b[^]*\b(width|height|top|left|margin|padding)\s*:/.test(line))
        add('hint', '§6 Bewegung', at, 'Animation einer Layout-Property: nur transform/opacity animieren.');
      if (/\banimate-(bounce|ping)\b/.test(line)) add('blocker', '§6 Bewegung', at, 'animate-bounce/ping: zu laut.');
    });

    // §7 Inhalt
    if (!isDraft(txt)) {
      for (const rx of CFG.placeholder) if (rx.test(txt) && !/scripts\//.test(rel)) add(isContent ? 'blocker' : 'hint', '§7 Inhalt', rel, `Platzhaltertext gefunden (${rx}).`);
      for (const rx of CFG.forbiddenContent) if (rx.test(txt)) add('blocker', '§7 Freigabe', rel, `Nicht freigegebener Inhalt (${rx}).`);
    }
  }
  if (!reducedMotionFound) add('blocker', '§6 Bewegung', 'src/', 'Kein prefers-reduced-motion / useReducedMotion gefunden.');
}

// ---------- Barrierefreiheit im Browser (§0, WCAG 2.2 AA) ----------
let AXE_SRC;
function loadAxe() {
  if (AXE_SRC !== undefined) return AXE_SRC;
  for (const base of [join(process.cwd(), 'package.json'), import.meta.url]) {
    try { AXE_SRC = readFileSync(createRequire(base).resolve('axe-core/axe.min.js'), 'utf8'); return AXE_SRC; } catch {}
  }
  AXE_SRC = null;
  add('blocker', '§0 A11y', 'axe-core', 'axe-core fehlt (npm i -D axe-core): WCAG-Prüfung nicht gelaufen.');
  return null;
}

async function a11yCheck(page, where, vpName) {
  // 1) axe-core: WCAG 2.0/2.1/2.2 A + AA
  const axe = loadAxe();
  if (axe) {
    await page.addScriptTag({ content: axe });
    const res = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations', 'incomplete'] });
      const map = (v) => ({ id: v.id, help: v.help, impact: v.impact, tags: v.tags.filter((t) => /^wcag\d{3,}/.test(t)), nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), count: v.nodes.length });
      return { violations: r.violations.map(map), incomplete: r.incomplete.map(map) };
    });
    for (const v of res.violations)
      add('blocker', '§0 A11y', where, `axe ${v.id} (${v.tags.join(', ') || v.impact}): ${v.help}. ${v.count}× z. B. \`${v.nodes.join('`, `')}\``);
    for (const v of res.incomplete.filter((v) => v.id !== 'color-contrast'))
      add('hint', '§0 A11y', where, `axe prüft manuell ${v.id}: ${v.help} (${v.count}×)`);
  }

  // 2) Struktur, Zielgröße 24 px, Tastatur und Fokus
  const r = await page.evaluate(() => {
    const vis = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden'; };
    const lang = document.documentElement.getAttribute('lang') || '';
    const landmarks = ['header', 'nav', 'main', 'footer'].filter((t) => !document.querySelector(`${t},[role=${{ header: 'banner', nav: 'navigation', main: 'main', footer: 'contentinfo' }[t]}]`));
    const tiny = [...document.querySelectorAll('a,button,[role=button],input,select,textarea')].filter(vis).filter((el) => {
      const b = el.getBoundingClientRect(); const inline = getComputedStyle(el).display === 'inline' && el.closest('p,li');
      return !inline && (b.width < 24 || b.height < 24);
    }).map((el) => (el.textContent.trim() || el.getAttribute('aria-label') || el.tagName).slice(0, 20)).slice(0, 8);
    const live = !!document.querySelector('[aria-live],[role=log],[role=status]');
    const hasForm = !!document.querySelector('input,textarea');
    return { lang, landmarks, tiny, live, hasForm };
  });
  const wantLang = /^\/en(\/|$)/.test(new URL(page.url()).pathname) ? 'en' : 'de';
  if (!new RegExp(`^${wantLang}\\b`, 'i').test(r.lang)) add('blocker', '§0 A11y', where, `<html lang="${r.lang}">: "${wantLang}" erwartet (3.1.1).`);
  if (r.landmarks.length) add('blocker', '§0 A11y', where, `Landmark fehlt: ${r.landmarks.join(', ')} (1.3.1).`);
  if (r.tiny.length) add('blocker', '§0 A11y', where, `Ziele < 24 × 24 px (2.5.8): ${r.tiny.join(', ')}`);
  if (r.hasForm && !r.live) add('hint', '§0 A11y', where, 'Eingabefeld ohne aria-live-Region für Antworten (4.1.3).');

  if (vpName !== 'desktop') return;
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  const steps = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const st = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const focusStyle = `${s.outlineStyle}|${s.outlineWidth}|${s.outlineColor}|${s.boxShadow}|${s.backgroundColor}|${s.textDecorationLine}|${s.borderColor}`;
      el.blur();
      const s2 = getComputedStyle(el);
      const base = `${s2.outlineStyle}|${s2.outlineWidth}|${s2.outlineColor}|${s2.boxShadow}|${s2.backgroundColor}|${s2.textDecorationLine}|${s2.borderColor}`;
      el.focus({ preventScroll: true });
      const b = el.getBoundingClientRect();
      const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
      const obscured = b.top >= 0 && b.bottom <= innerHeight && top && !el.contains(top) && !top.contains(el);
      const label = (el.textContent.trim() || el.getAttribute('aria-label') || el.tagName).slice(0, 25);
      const href = el.getAttribute('href') || '';
      return { label, href, visible: focusStyle !== base && !(s.outlineStyle === 'none' && s.boxShadow === 'none' && focusStyle.split('|').slice(4).join() === base.split('|').slice(4).join()), obscured };
    });
    if (!st) break;
    if (steps.length && steps[0].label === st.label && steps[0].href === st.href) break; // Runde komplett
    steps.push(st);
  }
  if (!steps.length) add('blocker', '§0 A11y', where, 'Per Tab ist nichts erreichbar (2.1.1).');
  else if (!/inhalt|content|main/i.test(steps[0].label + steps[0].href)) add('blocker', '§0 A11y', where, `Erstes Tab-Ziel ist "${steps[0].label}", kein "Zum Inhalt springen"-Link (2.4.1).`);
  const noFocus = steps.filter((s) => !s.visible).map((s) => s.label);
  if (noFocus.length) add('blocker', '§0 A11y', where, `Fokus nicht sichtbar bei: ${[...new Set(noFocus)].slice(0, 8).join(', ')} (2.4.7).`);
  const hiddenFocus = steps.filter((s) => s.obscured).map((s) => s.label);
  if (hiddenFocus.length) add('blocker', '§0 A11y', where, `Fokus verdeckt bei: ${hiddenFocus.slice(0, 5).join(', ')} (2.4.11).`);
}

// ---------- Browser-Prüfung ----------
async function browserCheck() {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch {} }
  if (!chromium) { add('hint', '—', 'playwright', 'Playwright nicht installiert (npm i -D playwright), Browser-Prüfung übersprungen.'); return []; }
  mkdirSync(CFG.outDir, { recursive: true });
  const browser = await chromium.launch();
  const shots = [];
  let routes = ROUTES;
  if (!routes) {
    const page = await browser.newPage();
    await page.goto(URL_BASE, { waitUntil: 'networkidle' });
    const links = await page.$$eval('a[href]', (as) => as.map((a) => new URL(a.href).pathname));
    routes = ['/', ...new Set(links.filter((p) => /^\/cases\/[^/.]+\/?$/.test(p)))];
    // Englische Fassung: Startseite und ein Case reichen, die Vorlagen sind dieselben
    const firstCase = routes[1];
    routes.push('/en/', ...(firstCase ? [`/en${firstCase}`] : []));
    await page.close();
  }

  for (const [vpName, vp] of Object.entries(CFG.viewports)) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    for (const theme of CFG.themes) for (const route of routes) {
      const where = `${route} @${vpName}${theme === 'light' ? '' : ' ' + theme}`;
      await page.goto(new URL(route, URL_BASE).href, { waitUntil: 'networkidle' });
      await page.evaluate((t) => { if (t === 'light') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} }, theme);
      await page.waitForTimeout(1200); // Intro-Animationen auslaufen lassen
      const slug = (route.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home') + `-${vpName}` + (theme === 'light' ? '' : `-${theme}`);
      await page.screenshot({ path: join(CFG.outDir, `${slug}-fold.png`) });
      // Fixe Overlays (z. B. Grain) decken im Full-Page-Shot nur den ersten Viewport ab und erzeugen eine Scheinkante.
      const overlay = await page.addStyleTag({ content: '.grain::before,.grain::after{display:none!important}' });
      await page.screenshot({ path: join(CFG.outDir, `${slug}-full.png`), fullPage: true });
      await overlay.evaluate((n) => n.remove());
      shots.push(`${slug}-fold.png`, `${slug}-full.png`);

      const m = await page.evaluate(({ accent, minTap }) => {
        const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const parse = (c) => { /* über Canvas normalisieren: oklab(), color-mix() usw. werden zu sRGB */ cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
        const hex = (c) => { const { r, g, b } = parse(c); return '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
        const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const bgOf = (el) => { while (el) { const c = parse(getComputedStyle(el).backgroundColor); if (c.a > 0.5) return c; el = el.parentElement; } return { r: 10, g: 10, b: 13 }; };
        const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; };
        const inFold = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
        const textEls = [...document.querySelectorAll('body *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && vis(el));

        const foldSizes = new Set(textEls.filter(inFold).map((el) => getComputedStyle(el).fontSize));
        const families = new Set(textEls.map((el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase()));
        const weights = new Set(textEls.map((el) => getComputedStyle(el).fontWeight));
        const accentEls = [...document.querySelectorAll('body *')].filter((el) => vis(el) && inFold(el)).filter((el) => {
          const s = getComputedStyle(el);
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          return accent.includes(hex(s.backgroundColor)) && parse(s.backgroundColor).a > 0.5 || (own && accent.includes(hex(s.color)));
        }).length;
        const lowContrast = [];
        for (const el of textEls) {
          const s = getComputedStyle(el); const fg = parse(s.color); if (fg.a < 0.3) continue;
          const L1 = lum(fg), L2 = lum(bgOf(el)); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 600);
          if (ratio < (large ? 3 : 4.5)) lowContrast.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 40)}" ${ratio.toFixed(2)}:1`);
        }
        const heads = [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis);
        const dupHeads = Object.entries(heads.reduce((a, h) => { const t = h.textContent.trim(); a[t] = (a[t] || 0) + 1; return a; }, {})).filter(([, n]) => n > 1).map(([t]) => t);
        const h1 = document.querySelectorAll('h1').length;
        let skip = null, prev = 0;
        for (const h of heads) { const l = +h.tagName[1]; if (prev && l > prev + 1) { skip = `${'h' + prev} → ${h.tagName.toLowerCase()} "${h.textContent.trim().slice(0, 30)}"`; break; } prev = l; }
        const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
        const smallTaps = [...document.querySelectorAll('a,button,[role=button],input,select')].filter(vis).filter((el) => { const r = el.getBoundingClientRect(); return r.height < minTap && r.width < minTap * 3 && getComputedStyle(el).display !== 'inline'; }).map((el) => el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label') || el.tagName).slice(0, 8);
        const imgsNoAlt = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
        const ctas = [...document.querySelectorAll('a,button')].filter((el) => vis(el) && inFold(el) && parse(getComputedStyle(el).backgroundColor).a > 0.5 && getComputedStyle(el).borderRadius.startsWith('9')).length;
        const bodyText = document.body.innerText;
        const placeholder = /platzhalter|lorem ipsum|\bTODO\b/i.test(bodyText);
        const slop = { underline: [], highlight: [], gradText: [], glow: [] };
        for (const el of textEls) {
          const s = getComputedStyle(el); const t = el.textContent.trim().slice(0, 30);
          if (s.textDecorationLine.includes('underline')) slop.underline.push(t);
          if (s.display === 'inline' && parse(s.backgroundColor).a > 0.2 && el.closest('h1,h2,h3,p,li')) slop.highlight.push(t);
          if (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text') slop.gradText.push(t);
          if (s.textShadow !== 'none') slop.glow.push(t);
          for (const pe of ['::before', '::after']) { const ps = getComputedStyle(el, pe); if (ps.content !== 'none' && ps.position === 'absolute' && parseFloat(ps.height) <= 12 && parse(ps.backgroundColor).a > 0.2 && el.closest('h1,h2,h3,p,a')) slop.highlight.push(t + pe); }
        }
        const emoji = /[\u{1F300}-\u{1FAFF}\u{2728}\u{2B50}]/u.test(bodyText);
        const shadows = [...document.querySelectorAll('body *')].filter((el) => vis(el) && getComputedStyle(el).boxShadow !== 'none').length;
        return { foldSizes: [...foldSizes], families: [...families], weights: [...weights], accentEls, lowContrast: lowContrast.slice(0, 8), dupHeads, h1, skip, overflowX, smallTaps, imgsNoAlt, ctas, placeholder, shadows, slop, emoji };
      }, { accent: CFG.accent, minTap: CFG.minTapTarget });

      if (m.foldSizes.length > CFG.maxFontSizesPerViewport) add('hint', '§3 Typo', where, `${m.foldSizes.length} Schriftgrößen im ersten Screen (max. ${CFG.maxFontSizesPerViewport}): ${m.foldSizes.join(', ')}`);
      const badFam = m.families.filter((f) => !CFG.allowedFontFamilies.some((a) => f.includes(a)));
      if (badFam.length) add('blocker', '§3 Typo', where, `Fremde Schriftfamilie: ${badFam.join(', ')}`);
      if (m.weights.some((w) => +w >= 800)) add('blocker', '§3 Typo', where, `Gewicht ≥ 800 im Einsatz (${m.weights.join(', ')}).`);
      if (m.accentEls > CFG.maxAccentElementsPerViewport) add('hint', '§2 Akzent', where, `${m.accentEls} Akzent-Elemente im ersten Screen (max. ${CFG.maxAccentElementsPerViewport}).`);
      if (m.lowContrast.length) add('blocker', '§2 Kontrast', where, `Zu wenig Kontrast: ${m.lowContrast.join(' · ')}`);
      if (m.dupHeads.length) add('blocker', '§3 Typo', where, `Doppelte Überschrift: ${m.dupHeads.join(', ')}`);
      if (m.h1 !== 1) add('blocker', '§1 Semantik', where, `${m.h1} h1-Elemente (genau 1 erwartet).`);
      if (m.skip) add('hint', '§1 Semantik', where, `Überschriften-Sprung: ${m.skip}`);
      if (m.overflowX) add('blocker', '§4 Raster', where, 'Horizontales Scrollen.');
      if (vpName === 'mobile' && m.smallTaps.length) add('hint', '§4 Raster', where, `Touch-Ziele < ${CFG.minTapTarget} px: ${m.smallTaps.join(', ')}`);
      if (m.imgsNoAlt) add('blocker', '§1 Semantik', where, `${m.imgsNoAlt} Bilder ohne alt.`);
      if (m.ctas > 2) add('hint', '§8 Streichliste', where, `${m.ctas} gefüllte Buttons im ersten Screen (max. 2 CTAs).`);
      if (m.placeholder) add('blocker', '§7 Inhalt', where, 'Platzhaltertext sichtbar.');
      for (const [k, label] of [['underline', 'Unterstrichener Text'], ['highlight', 'Textmarker-Highlight'], ['gradText', 'Gradient-Text'], ['glow', 'Text-Glow']])
        if (m.slop[k].length) add('blocker', '§1a AI Slop', where, `${label}: ${[...new Set(m.slop[k])].slice(0, 6).join(' · ')}`);
      if (m.emoji) add('blocker', '§1a AI Slop', where, 'Emoji sichtbar.');
      if (m.shadows) add('hint', '§5 Form', where, `${m.shadows} Elemente mit box-shadow.`);
      await a11yCheck(page, where, vpName);
    }
    await ctx.close();
  }

  // Reduced Motion: Seite muss ohne Animation sofort vollständig sein
  const ctx = await browser.newContext({ viewport: CFG.viewports.desktop, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL_BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(150);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('h1,h2,p,a')].filter((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.top < innerHeight && r.width > 0 && +s.opacity < 0.9; }).length);
  if (hidden) add('blocker', '§6 Bewegung', '/ @reduced-motion', `${hidden} Textelemente nach 150 ms noch (halb) unsichtbar, obwohl Reduced Motion aktiv ist.`);
  await page.screenshot({ path: join(CFG.outDir, 'home-reduced-motion.png') });
  // Reflow bei 320 px (entspricht 1280 px bei 400 % Zoom, 1.4.10) und erhöhte Textabstände (1.4.12)
  await page.setViewportSize({ width: 320, height: 640 });
  for (const route of routes) {
    await page.goto(new URL(route, URL_BASE).href, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
    const clip = await page.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth + 1, cut: [...document.querySelectorAll('h1,h2,h3,p,a,button')].filter((el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === 'hidden').length }));
    if (clip.x) add('blocker', '§0 A11y', `${route} @320px`, 'Horizontales Scrollen bei 320 px Breite (1.4.10).');
    if (clip.cut) add('blocker', '§0 A11y', `${route} @320px`, `${clip.cut} Elemente schneiden Text ab, wenn Textabstände erhöht werden (1.4.12).`);
  }
  shots.push('home-reduced-motion.png');
  await ctx.close();
  await browser.close();
  return shots;
}

// ---------- Bericht ----------
staticCheck();
const shots = URL_BASE ? await browserCheck() : [];
const blockers = findings.filter((f) => f.level === 'blocker');
const hints = findings.filter((f) => f.level === 'hint');
const fmt = (f) => `- **${f.rule}** \`${f.where}\` ${f.msg}`;
const report = [
  `# Design-Check ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
  '',
  `Urteil: ${blockers.length ? `⛔ ${blockers.length} Blocker` : hints.length ? '⚠️ nur Hinweise' : '✅ sauber'} · ${hints.length} Hinweise`,
  URL_BASE ? `Geprüft: ${URL_BASE}` : 'Nur statisch geprüft (für Screenshots: `--url http://localhost:4321`).',
  '', '## Blocker', ...(blockers.length ? blockers.map(fmt) : ['- keine']),
  '', '## Hinweise', ...(hints.length ? hints.map(fmt) : ['- keine']),
  ...(shots.length ? ['', '## Screenshots', ...shots.map((s) => `- ${CFG.outDir}/${s}`)] : []),
  '', 'Maßstab: DESIGN.md. Visuelles Urteil: Subagent `design-guardian`.',
].join('\n');
mkdirSync(CFG.outDir, { recursive: true });
writeFileSync(join(CFG.outDir, 'report.md'), report);
console.log(report);
process.exit(blockers.length && !NO_FAIL ? 1 : 0);
