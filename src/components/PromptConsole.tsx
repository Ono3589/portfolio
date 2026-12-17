import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { t, type Lang } from '../i18n/ui';

/**
 * "Frag mein Portfolio": interaktive Konsole, die Fragen aus den strukturierten
 * Portfolio-Daten beantwortet.
 *
 * ANNAHME (V1): Die Antworten entstehen lokal per Stichwort-Abgleich, ohne LLM,
 * ohne Server und ohne Kosten. Die Schnittstelle (knowledge rein, answer raus) ist
 * so geschnitten, dass sie später gegen einen Endpoint mit Claude getauscht werden kann.
 */

export interface KnowledgeItem {
  id: string;
  title: string;
  text: string;
  keywords: string[];
  href?: string;
}

interface Message { role: 'user' | 'bot'; text: string; href?: string; title?: string }

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9äöüß ]/g, ' ');

// Füllwörter beider Sprachen zählen nicht, sonst gewinnt "Wie ich Teams führe" jede "Wie …"-Frage
const STOPWORDS = new Set([
  'wie', 'was', 'wer', 'wo', 'ich', 'dich', 'dir', 'mich', 'mir', 'du', 'der', 'die', 'das', 'und', 'ein', 'eine', 'einen', 'kann', 'kannst', 'bist', 'hast', 'gibt', 'mit', 'fur', 'von',
  'how', 'what', 'who', 'where', 'can', 'could', 'you', 'your', 'the', 'and', 'are', 'does', 'did', 'for', 'with', 'about', 'tell', 'use', 'using',
]);

function answer(q: string, knowledge: KnowledgeItem[]): KnowledgeItem | null {
  const tokens = normalize(q).split(/\s+/).filter((t) => (t.length > 2 || t === 'ai' || t === 'ki') && !STOPWORDS.has(t));
  let best: KnowledgeItem | null = null;
  let bestScore = 0;
  for (const k of knowledge) {
    const hay = normalize([k.title, ...k.keywords].join(' '));
    const score = tokens.reduce((s, t) => s + (hay.includes(t) ? 2 : 0) + (normalize(k.text).includes(t) ? 0.5 : 0), 0);
    if (score > bestScore) { best = k; bestScore = score; }
  }
  return bestScore >= 2 ? best : null;
}

export default function PromptConsole({ knowledge, lang = 'de' }: { knowledge: KnowledgeItem[]; lang?: Lang }) {
  const s = t(lang).console;
  const [messages, setMessages] = useState<Message[]>([{ role: 'bot', text: s.greeting }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  const ask = (q: string) => {
    const question = q.trim();
    if (!question || typing) return;
    setMessages((m) => [...m, { role: 'user', text: question }]);
    setInput('');
    setTyping(true);
    const hit = answer(question, knowledge);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        hit
          ? { role: 'bot', text: hit.text, href: hit.href, title: hit.title }
          : { role: 'bot', text: s.fallback },
      ]);
    }, 550);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-ink-2">
      <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-xs text-mute">
        <span>{s.title}</span>
      </div>

      <div ref={listRef} className="h-80 space-y-4 overflow-y-auto p-5" role="log" aria-live="polite" aria-label={s.log} tabIndex={0}>
        <AnimatePresence initial={false}>
          {messages.map((m, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35 }}
              className={m.role === 'user' ? 'flex justify-end' : 'flex'}
            >
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[80%] rounded-2xl rounded-br-sm bg-lime px-4 py-2.5 text-on-lime'
                    : 'max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-ink px-4 py-2.5 text-paper/90'
                }
              >
                {m.title && <p className="mb-1 font-display text-sm text-lime-fg">{m.title}</p>}
                <p className="leading-relaxed">{m.text}</p>
                {m.href && (
                  <a href={m.href} className="mt-2 inline-block text-sm font-medium text-paper hover:text-mute">
                    {s.more}
                  </a>
                )}
              </div>
            </motion.div>
          ))}
          {typing && (
            <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-1 px-2">
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="h-2 w-2 rounded-full bg-mute"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.12 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap gap-2 px-5 pb-3">
        {s.suggestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => ask(q)}
            className="min-h-8 rounded-full border border-line px-3 py-1.5 text-xs text-mute transition hover:border-lime hover:text-paper"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); ask(input); }}
        className="flex items-center gap-3 border-t border-line px-5 py-4"
      >
        <label htmlFor="ask" className="shrink-0 text-xs text-mute">{s.label}</label>
        <input
          id="ask"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={s.placeholder}
          className="min-h-9 min-w-0 flex-1 rounded-md bg-transparent px-2 placeholder:text-mute"
          autoComplete="off"
        />
        <button type="submit" className="rounded-full bg-paper px-4 py-1.5 text-sm font-medium text-ink transition hover:bg-lime hover:text-on-lime">
          {s.submit}
        </button>
      </form>
    </div>
  );
}
