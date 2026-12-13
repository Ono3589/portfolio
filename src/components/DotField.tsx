import { useEffect, useRef } from 'react';

/**
 * Cursor-reaktives Punktfeld. Punkte weichen dem Zeiger aus und färben sich ein.
 * Respektiert prefers-reduced-motion (zeichnet dann ein statisches Feld).
 */
export default function DotField({ gap = 26 }: { gap?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const still = () => reduced || document.documentElement.dataset.motion === 'paused';
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let w = 0, h = 0, dpr = 1, raf = 0, t = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      t += 0.012;
      const cs = getComputedStyle(document.documentElement);
      const hot = cs.getPropertyValue('--dot-hot').trim().split(/\s+/).join(',') || '198,255,61';
      const rest = cs.getPropertyValue('--dot-rest').trim().split(/\s+/).join(',') || '242,240,234';
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      ctx.clearRect(0, 0, w, h);
      const R = 170;
      for (let y = gap / 2; y < h; y += gap) {
        for (let x = gap / 2; x < w; x += gap) {
          const dx = x - pointer.x, dy = y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const f = Math.max(0, 1 - dist / R);
          const wave = still() ? 0 : Math.sin(x * 0.012 + y * 0.009 + t) * 0.5 + 0.5;
          const px = x + (dist ? (dx / dist) * f * 18 : 0);
          const py = y + (dist ? (dy / dist) * f * 18 : 0);
          const size = 0.9 + wave * 0.7 + f * 2.6;
          ctx.fillStyle = f > 0.02
            ? `rgba(${hot},${0.25 + f * 0.75})`
            : `rgba(${rest},${0.08 + wave * 0.1})`;
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = 0;
      // Läuft nur, solange das Feld sichtbar ist und Bewegung erlaubt ist
      if (!still() && w > 0) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf) draw(); };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - r.left; pointer.ty = e.clientY - r.top;
      if (still()) kick();
    };
    const onLeave = () => { pointer.tx = -9999; pointer.ty = -9999; };

    resize(); draw();
    const themeObs = new MutationObserver(() => kick());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
    const ro = new ResizeObserver(() => { resize(); kick(); });
    ro.observe(canvas);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      themeObs.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [gap]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
