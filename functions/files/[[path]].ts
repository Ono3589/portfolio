// Sperrt den direkten Abruf der Lebenslauf-PDFs unter /files/.
// Der Download läuft nur über das Formular (POST /api/lebenslauf), das die Datei intern über ASSETS holt.
export function onRequest({ request }: { request: Request }): Response {
  return Response.redirect(new URL('/#lebenslauf', request.url).toString(), 302);
}
