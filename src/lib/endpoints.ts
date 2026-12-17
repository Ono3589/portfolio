import type { APIRoute, GetStaticPaths } from 'astro';
import { getProfile } from '../data/profile';
import { localePath, type Lang } from '../i18n/ui';
import { getAiCases, type CaseEntry } from './cases';
import { caseToMarkdown, llmsIndex } from './llms';
import { personLd, caseJson } from './structured-data';
import { portraitUrl, publicPortraits } from './portraits';
import { publicTestimonials } from './testimonials';

/**
 * AI-Endpunkte in beiden Sprachen. Die Dateien unter src/pages/ und src/pages/en/ rufen nur diese Funktionen auf.
 * Deutsch: /llms.txt, /profile.json, /cases/<slug>.json|.md. Englisch: dasselbe unter /en/.
 */
const text = (body: string, type = 'text/plain') => new Response(body, { headers: { 'Content-Type': `${type}; charset=utf-8` } });

export const llmsTxt = (lang: Lang): APIRoute => async ({ site }) => text(llmsIndex(await getAiCases(lang), site!, lang));

export const llmsFullTxt = (lang: Lang): APIRoute => async ({ site }) => {
  const cases = await getAiCases(lang);
  return text([llmsIndex(cases, site!, lang), ...cases.map((c) => '\n---\n\n' + caseToMarkdown(c, site!, lang))].join('\n'));
};

export const profileJson = (lang: Lang): APIRoute => async ({ site }) => {
  const profile = getProfile(lang);
  const cases = await getAiCases(lang);
  const u = (p: string) => new URL(localePath(lang, p), site).href;
  return Response.json({
    lang,
    ...profile,
    portraits: await publicPortraits(site!, lang),
    testimonials: publicTestimonials(),
    cv: profile.cv ? new URL(profile.cv, site).href : undefined,
    schema: personLd(site!, await portraitUrl('profile', site!), lang),
    cases: cases.map((c) => ({ id: c.id, title: c.data.title, summary: c.data.summary, url: u(`/cases/${c.id}/`), json: u(`/cases/${c.id}.json`) })),
    alternate: { de: new URL('/profile.json', site).href, en: new URL('/en/profile.json', site).href },
  });
};

export const aiCasePaths = (lang: Lang) =>
  (async () => (await getAiCases(lang)).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const caseJsonRoute = (lang: Lang): APIRoute => ({ props, site }) => Response.json(caseJson(props.entry as CaseEntry, site!, lang));

export const caseMdRoute = (lang: Lang): APIRoute => ({ props, site }) =>
  text(caseToMarkdown(props.entry as CaseEntry, site!, lang), 'text/markdown');
