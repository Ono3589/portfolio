import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import DotField from './DotField';
import GeoField from './GeoField';

interface Props {
  prefix: string;
  roles: readonly string[];
  subline: string;
  summary: string;
  availability: string;
}

/** Hero-Variante C: Die Headline wechselt live zwischen den Disziplinen. */
export default function Hero({ prefix, roles, subline, summary, availability }: Props) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  // Pausenschalter (WCAG 2.2.2): gilt für Headline, Punktfeld und Oktopus, gespeichert in html[data-motion]
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setPaused(root.dataset.motion === 'paused');
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || paused) return;
    const id = setInterval(() => setI((n) => (n + 1) % roles.length), 2400);
    return () => clearInterval(id);
  }, [roles.length, reduce, paused]);

  const toggleMotion = () => {
    const root = document.documentElement;
    if (paused) delete root.dataset.motion;
    else root.dataset.motion = 'paused';
    try {
      localStorage.setItem('motion', paused ? 'on' : 'paused');
    } catch {}
  };

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section data-hero className="relative">
      <div data-hero-inner className="relative flex min-h-dvh items-end overflow-hidden pb-20 pt-32">
      <div className="dot-field absolute inset-0 md:hidden"><DotField /></div>
      <GeoField />

      <div data-hero-copy className="relative mx-auto w-full max-w-7xl px-6">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-ink px-3 py-1 text-xs text-mute"
        >
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex h-2 w-2 rounded-full bg-lime" />
          </span>
          {availability}
        </motion.p>

        <h1 className="font-display text-[clamp(2.25rem,8.5vw,8.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          <motion.span
            className="block"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease }}
          >
            {prefix}
          </motion.span>
          <span className="relative block h-[1.05em] overflow-hidden text-lime-fg">
            <span className="sr-only">{roles.join(', ')}</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={roles[i]}
                aria-hidden="true"
                className="absolute left-0 top-0 block whitespace-nowrap"
                initial={{ y: '100%' }}
                animate={{ y: '0%' }}
                exit={{ y: '-100%' }}
                transition={{ duration: 0.6, ease }}
              >
                {roles[i]}.
              </motion.span>
            </AnimatePresence>
          </span>
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease }}
          className="mt-10 grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end"
        >
          <div className="max-w-xl">
            <p className="font-display text-xl text-paper md:text-2xl">{subline}</p>
            <p className="mt-4 leading-relaxed text-mute">{summary}</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <a href="#frag" className="rounded-full bg-lime px-6 py-3 font-medium text-on-lime transition-colors hover:bg-paper hover:text-ink">
              Frag mein Portfolio
            </a>
            <a href="#arbeit" className="rounded-full border border-line px-6 py-3 transition hover:border-paper">
              Projekte ansehen
            </a>
          </div>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={toggleMotion}
        className="absolute bottom-6 right-6 z-10 inline-flex min-h-6 items-center gap-2 px-1 text-xs text-mute transition-colors hover:text-paper motion-reduce:hidden"
      >
        <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true" fill="currentColor">
          {paused ? <path d="M3 1.5 L10.5 6 L3 10.5 Z" /> : <><rect x="2" y="1.5" width="3" height="9" /><rect x="7" y="1.5" width="3" height="9" /></>}
        </svg>
        {paused ? 'Bewegung fortsetzen' : 'Bewegung anhalten'}
      </button>
      </div>
    </section>
  );
}
