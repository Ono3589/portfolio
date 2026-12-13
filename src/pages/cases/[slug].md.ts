import type { APIRoute, GetStaticPaths } from 'astro';
import type { CollectionEntry } from 'astro:content';
import { getAiCases } from '../../lib/cases';
import { caseToMarkdown } from '../../lib/llms';

export const getStaticPaths = (async () =>
  (await getAiCases()).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) =>
  new Response(caseToMarkdown(props.entry as CollectionEntry<'cases'>, site!), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
