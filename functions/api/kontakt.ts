// Kontaktformular: prüft die Angaben und schickt Onofrio eine Mail. Gespeichert wird nichts.
import { WRITE_DIRECTLY, clean, EMAIL_RE, isSpam, mailReady, methodNotAllowed, reply, sendMail, turnstileOk, TURNSTILE_ERROR, type Ctx, type FieldErrors } from '../../server/forms';

const PAGES = { ok: '/kontakt/gesendet/', fail: '/kontakt/fehler/' };
const THANKS = 'Danke, deine Nachricht ist angekommen. Ich melde mich so bald wie möglich bei dir.';

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!mailReady(env)) {
    return reply(request, 503, { ok: false, message: `Das Formular ist gerade nicht erreichbar. ${WRITE_DIRECTLY}` }, PAGES);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(request, 400, { ok: false, message: 'Die Anfrage war unvollständig. Bitte versuch es noch einmal.' }, PAGES);
  }
  if (isSpam(form)) return reply(request, 200, { ok: true, message: THANKS }, PAGES);

  const name = clean(form.get('name'), 120);
  const email = clean(form.get('email'), 200);
  const company = clean(form.get('company'), 160);
  const message = clean(form.get('message'), 5000);

  const errors: FieldErrors = {};
  if (!name) errors.name = 'Bitte gib deinen Namen an.';
  if (!email) errors.email = 'Bitte gib deine E-Mail-Adresse an.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Bitte gib eine gültige E-Mail-Adresse an, zum Beispiel name@firma.de.';
  if (!message) errors.message = 'Bitte schreib mir kurz, worum es geht.';
  if (!(await turnstileOk(env, form, request))) errors.turnstile = TURNSTILE_ERROR;
  if (Object.keys(errors).length) return reply(request, 422, { ok: false, message: 'Bitte prüf die markierten Felder.', errors }, PAGES);

  const text = [
    `Name: ${name}`,
    `E-Mail: ${email}`,
    company ? `Unternehmen: ${company}` : null,
    '',
    message,
    '',
    '--',
    'Über das Kontaktformular auf www.odifranco.de. „Antworten“ geht direkt an die Person.',
  ].filter((l) => l !== null).join('\n');

  const sent = await sendMail(env, { subject: `Kontakt: ${name}${company ? ` (${company})` : ''}`, text, replyTo: email });
  if (!sent) return reply(request, 502, { ok: false, message: `Die Nachricht konnte gerade nicht verschickt werden. ${WRITE_DIRECTLY}` }, PAGES);
  return reply(request, 200, { ok: true, message: THANKS }, PAGES);
}

export function onRequest(): Response {
  return methodNotAllowed();
}
