/**
 * Keystatic-API für die Online-Bearbeitung (GitHub-Modus) als Cloudflare Pages Function.
 * Cloudflare baut alles unter functions/ beim Deploy automatisch mit. Der Rest der Seite bleibt statisch.
 * Übernimmt Login per GitHub und reicht Lese- und Schreibzugriffe an das Repo durch.
 *
 * Nötige Variablen im Pages-Projekt (Einstellungen > Variablen und Geheimnisse):
 * KEYSTATIC_GITHUB_CLIENT_ID, KEYSTATIC_GITHUB_CLIENT_SECRET, KEYSTATIC_SECRET, PUBLIC_KEYSTATIC_GITHUB_APP_SLUG.
 */
import { makeGenericAPIRouteHandler } from '@keystatic/core/api/generic';
import config from '../../../keystatic.config';

interface Env {
  KEYSTATIC_GITHUB_CLIENT_ID?: string;
  KEYSTATIC_GITHUB_CLIENT_SECRET?: string;
  KEYSTATIC_SECRET?: string;
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  const handler = makeGenericAPIRouteHandler(
    {
      config,
      clientId: env.KEYSTATIC_GITHUB_CLIENT_ID,
      clientSecret: env.KEYSTATIC_GITHUB_CLIENT_SECRET,
      secret: env.KEYSTATIC_SECRET,
    },
    { slugEnvName: 'PUBLIC_KEYSTATIC_GITHUB_APP_SLUG' },
  );
  const { body, headers, status } = await handler(request);
  // TS-Typen von Uint8Array und BodyInit passen seit TS 5.7 nicht mehr exakt, zur Laufzeit ist es ok.
  return new Response(body as BodyInit | null, { status, headers });
};
