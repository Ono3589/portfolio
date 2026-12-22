// Lebenslauf-Download gegen Name und E-Mail: prüft die Angaben, benachrichtigt Onofrio
// und liefert die PDF sofort aus. Gespeichert wird nichts außer der Mail an Onofrio.
import { WRITE_DIRECTLY, clean, EMAIL_RE, isSpam, mailReady, methodNotAllowed, reply, sendMail, turnstileOk, TURNSTILE_ERROR, type Ctx, type FieldErrors } from '../../server/forms';

// Erfolg liefert immer die PDF, ok wird nur formal gebraucht.
const PAGES = { ok: '/#lebenslauf', fail: '/lebenslauf/fehler/' };
// Nur diese Dateien dürfen ausgeliefert werden.
const FILE_RE = /^\/files\/[a-z0-9-]+\.pdf$/;

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(request, 400, { ok: false, message: 'Die Anfrage war unvollständig. Bitte versuch es noch einmal.' }, PAGES);
  }

  const file = clean(form.get('file'), 200);
  if (!FILE_RE.test(file)) return reply(request, 400, { ok: false, message: 'Diese Datei gibt es nicht.' }, PAGES);

  const name = clean(form.get('name'), 120);
  const email = clean(form.get('email'), 200);
  const company = clean(form.get('company'), 160);

  const errors: FieldErrors = {};
  if (!name) errors.name = 'Bitte gib deinen Namen an.';
  if (!email) errors.email = 'Bitte gib deine E-Mail-Adresse an.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Bitte gib eine gültige E-Mail-Adresse an, zum Beispiel name@firma.de.';
  if (!isSpam(form) && !(await turnstileOk(env, form, request))) errors.turnstile = TURNSTILE_ERROR;
  if (Object.keys(errors).length) return reply(request, 422, { ok: false, message: 'Bitte prüf die markierten Felder.', errors }, PAGES);

  const pdf = await env.ASSETS.fetch(new URL(file, request.url));
  if (!pdf.ok) return reply(request, 404, { ok: false, message: `Der Lebenslauf ist gerade nicht verfügbar. ${WRITE_DIRECTLY}` }, PAGES);

  // Bots bekommen keine Benachrichtigung, Menschen schon. Scheitert die Mail, gibt es den Lebenslauf trotzdem.
  if (!isSpam(form) && mailReady(env)) {
    const text = [
      'Jemand hat deinen Lebenslauf heruntergeladen.',
      '',
      `Name: ${name}`,
      `E-Mail: ${email}`,
      company ? `Unternehmen: ${company}` : null,
      `Datei: ${file}`,
      '',
      '--',
      'Über www.odifranco.de. „Antworten“ geht direkt an die Person.',
    ].filter((l) => l !== null).join('\n');
    await sendMail(env, { subject: `Lebenslauf geladen: ${name}${company ? ` (${company})` : ''}`, text, replyTo: email });
  }

  // Erfolg: immer die PDF. Mit JavaScript lädt die Seite sie als Blob und startet den Download selbst.
  const filename = file.split('/').pop()!;
  return new Response(pdf.body, {
    status: 200,
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="${filename}"`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

export function onRequest(): Response {
  return methodNotAllowed();
}
