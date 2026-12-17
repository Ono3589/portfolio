// Progressive Verbesserung für Kontaktformular und Lebenslauf-Download:
// Prüfung im Browser, Fehlermeldungen am Feld, Versand per fetch, Turnstile erst bei Bedarf laden.
// Ohne JavaScript schicken die Formulare normal ab und landen auf einer Ergebnisseite.

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const MESSAGES: Record<string, (v: string) => string> = {
  name: (v) => (v ? '' : 'Bitte gib deinen Namen an.'),
  email: (v) => (!v ? 'Bitte gib deine E-Mail-Adresse an.' : EMAIL_RE.test(v) ? '' : 'Bitte gib eine gültige E-Mail-Adresse an, zum Beispiel name@firma.de.'),
  message: (v) => (v ? '' : 'Bitte schreib mir kurz, worum es geht.'),
};
const fallback = (form: HTMLFormElement) =>
  `Das hat gerade nicht geklappt. Schreib mir bitte direkt${form.dataset.email ? ` an ${form.dataset.email}` : ' per E-Mail'}.`;

let turnstileLoading: Promise<void> | null = null;
function loadTurnstile() {
  turnstileLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.append(s);
  });
  return turnstileLoading;
}

function errorEl(form: HTMLFormElement, key: string) {
  const field = form.elements.namedItem(key);
  if (field instanceof HTMLElement && field.getAttribute('aria-describedby')) {
    return document.getElementById(field.getAttribute('aria-describedby')!.split(' ')[0]);
  }
  return form.querySelector<HTMLElement>(`[data-error="${key}"]`);
}

function showErrors(form: HTMLFormElement, errors: Record<string, string>) {
  form.querySelectorAll<HTMLElement>('.field-error').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  let first: HTMLElement | null = null;
  for (const [key, msg] of Object.entries(errors)) {
    if (!msg) continue;
    const target = errorEl(form, key);
    if (target) target.textContent = msg;
    const field = form.elements.namedItem(key);
    if (field instanceof HTMLElement) {
      field.setAttribute('aria-invalid', 'true');
      first ??= field;
    }
  }
  first?.focus();
}

function validate(form: HTMLFormElement) {
  const errors: Record<string, string> = {};
  for (const [key, check] of Object.entries(MESSAGES)) {
    const field = form.elements.namedItem(key);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      const msg = check(field.value.trim());
      if (msg) errors[key] = msg;
    }
  }
  return errors;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function enhance(form: HTMLFormElement) {
  if (form.dataset.enhanced) return;
  form.dataset.enhanced = 'true';
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const widget = form.querySelector<HTMLElement>('[data-turnstile]');
  let widgetId: string | undefined;

  // Turnstile erst laden, wenn jemand das Formular benutzt.
  if (widget) {
    form.addEventListener('focusin', () => {
      if (widgetId !== undefined) return;
      widgetId = '';
      loadTurnstile()
        .then(() => {
          widgetId = window.turnstile!.render(widget, { sitekey: widget.dataset.turnstile, language: 'de', appearance: 'interaction-only' });
        })
        .catch(() => (widgetId = undefined));
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    const errors = validate(form);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      status.textContent = 'Bitte prüf die markierten Felder.';
      return;
    }
    showErrors(form, {});
    button.disabled = true;
    status.textContent = form.dataset.form === 'lebenslauf' ? 'Lebenslauf wird vorbereitet …' : 'Nachricht wird gesendet …';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json, application/pdf' } });
      const type = res.headers.get('content-type') ?? '';
      if (res.ok && type.includes('application/pdf')) {
        const file = String(new FormData(form).get('file') ?? '').split('/').pop() || 'lebenslauf.pdf';
        download(await res.blob(), file);
        status.textContent = 'Danke, der Download hat begonnen.';
        return;
      }
      const data = type.includes('application/json') ? ((await res.json()) as { ok: boolean; message: string; errors?: Record<string, string> }) : null;
      if (res.ok && data?.ok) {
        form.reset();
        status.textContent = data.message;
      } else {
        if (data?.errors) showErrors(form, data.errors);
        status.textContent = data?.message ?? fallback(form);
      }
    } catch {
      status.textContent = fallback(form);
    } finally {
      button.disabled = false;
      if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
    }
  });
}

export function enhanceForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-form]').forEach(enhance);
}
