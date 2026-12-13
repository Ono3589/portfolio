import type { APIRoute } from 'astro';
import { getAiCases } from '../lib/cases';
import { llmsIndex } from '../lib/llms';

export const GET: APIRoute = async ({ site }) =>
  new Response(llmsIndex(await getAiCases(), site!), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
