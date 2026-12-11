import type { APIRoute } from 'astro';
import { getAiCases } from '../lib/cases';
import { caseToMarkdown, llmsIndex } from '../lib/llms';

export const GET: APIRoute = async ({ site }) => {
  const cases = await getAiCases();
  const body = [llmsIndex(cases, site!), ...cases.map((c) => '\n---\n\n' + caseToMarkdown(c, site!))].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
