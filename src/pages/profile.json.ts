import type { APIRoute } from 'astro';
import { profile } from '../data/profile';
import { getAiCases } from '../lib/cases';
import { personLd } from '../lib/structured-data';

export const GET: APIRoute = async ({ site }) => {
  const cases = await getAiCases();
  return Response.json({
    ...profile,
    schema: personLd(site!),
    cases: cases.map((c) => ({ id: c.id, title: c.data.title, summary: c.data.summary, url: new URL(`/cases/${c.id}/`, site).href, json: new URL(`/cases/${c.id}.json`, site).href })),
  });
};
