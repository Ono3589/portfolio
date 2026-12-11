import type { APIRoute, GetStaticPaths } from 'astro';
import type { CollectionEntry } from 'astro:content';
import { getAiCases } from '../../lib/cases';
import { caseJson } from '../../lib/structured-data';

export const getStaticPaths = (async () =>
  (await getAiCases()).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) =>
  Response.json(caseJson(props.entry as CollectionEntry<'cases'>, site!));
