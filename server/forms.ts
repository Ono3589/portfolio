// Gemeinsame Helfer für die Cloudflare Pages Functions (Kontaktformular, Lebenslauf-Download).
// Liegt bewusst außerhalb von functions/, damit daraus keine Route wird.
//
// Umgebungsvariablen (Cloudflare Pages > Einstellungen > Variablen und Secrets):
//   RESEND_API_KEY    API-Schlüssel von Resend (Pflicht)
//   CONTACT_TO        Empfänger der Benachrichtigungen (Pflicht)
//   CONTACT_FROM      Absender, z. B. "Portfolio <kontakt@send.odifranco.de>".
//                     Ohne verifizierte Domain: "Portfolio <onboarding@resend.dev>",
//                     dann darf CONTACT_TO nur die Adresse des Resend-Kontos sein.
//   TURNSTILE_SECRET  Geheimschlüssel von Cloudflare Turnstile (empfohlen, sonst nur Honeypot)
// Öffentlicher Turnstile-Site-Key: src/data/forms.ts (per PUBLIC_TURNSTILE_SITEKEY überschreibbar).

export interface Env {
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  TURNSTILE_SECRET?: string;
  ASSETS: { fetch: (input: Request | string | URL, init?: RequestInit) => Promise<Response> };
}

export interface Ctx {
  request: Request;
  env: Env;
}

import legal from '../src/data/legal.json';

/** Hinweis mit Mailadresse für den Fall, dass der Versand scheitert. */
export const WRITE_DIRECTLY = `Schreib mir bitte direkt an ${legal.email}.`;

export type FieldErrors = Record<string, string>;

export const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;

export function clean(v: FormDataEntryValue | null, max: number) {
  return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '';
}

export function wantsJson(req: Request) {
  return (req.headers.get('accept') ?? '').includes('application/json');
}

export function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** Antwort als JSON (mit JavaScript) oder als Weiterleitung auf eine Ergebnisseite (ohne). */
export function reply(req: Request, status: number, body: { ok: boolean; message: string; errors?: FieldErrors }, pages: { ok: string; fail: string }) {
  if (wantsJson(req)) return json(status, body);
  return Response.redirect(new URL(body.ok ? pages.ok : pages.fail, req.url).toString(), 303);
}

export function mailReady(env: Env) {
  return Boolean(env.RESEND_API_KEY && env.CONTACT_TO && env.CONTACT_FROM);
}

export function isSpam(form: FormData) {
  // Honeypot: Menschen sehen das Feld nicht, Bots füllen es aus.
  return clean(form.get('website'), 200) !== '';
}

export async function turnstileOk(env: Env, form: FormData, req: Request) {
  if (!env.TURNSTILE_SECRET) return true;
  const token = clean(form.get('cf-turnstile-response'), 4096);
  if (!token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  const ip = req.headers.get('cf-connecting-ip');
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const TURNSTILE_ERROR = 'Die Prüfung gegen Spam hat nicht geklappt. Bitte lade die Seite neu und versuch es noch einmal.';

export async function sendMail(env: Env, mail: { subject: string; text: string; replyTo: string }) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.CONTACT_FROM,
        to: [env.CONTACT_TO],
        reply_to: mail.replyTo,
        subject: mail.subject.slice(0, 180),
        text: mail.text,
      }),
    });
    if (!res.ok) console.error('Resend', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (err) {
    console.error('Resend nicht erreichbar', err);
    return false;
  }
}

export function methodNotAllowed() {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
