import type { APIRoute } from 'astro';

// KI-Crawler sind ausdrücklich willkommen.
// ANNAHME: bewusste Entscheidung für Sichtbarkeit in KI-Antworten. Bei Bedarf einzelne Bots sperren.
const bots = ['GPTBot', 'ClaudeBot', 'Claude-User', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'];

export const GET: APIRoute = ({ site }) => {
  const lines = [
    'User-agent: *',
    'Allow: /',
    '',
    ...bots.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', '']),
    `Sitemap: ${new URL('/sitemap-index.xml', site).href}`,
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
