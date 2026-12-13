import type { APIRoute } from 'astro';
import { profile } from '../data/profile';
import { getAiCases } from '../lib/cases';
import { personLd } from '../lib/structured-data';
import { portraitUrl, publicPortraits } from '../lib/portraits';
import { publicTestimonials } from '../lib/testimonials';

export const GET: APIRoute = async ({ site }) => {
  const cases = await getAiCases();
  return Response.json({
    ...profile,
    portraits: await publicPortraits(site!),
    testimonials: publicTestimonials(),
    cv: profile.cv ? new URL(profile.cv, site).href : undefined,
    schema: personLd(site!, await portraitUrl('profile', site!)),
    cases: cases.map((c) => ({ id: c.id, title: c.data.title, summary: c.data.summary, url: new URL(`/cases/${c.id}/`, site).href, json: new URL(`/cases/${c.id}.json`, site).href })),
  });
};
