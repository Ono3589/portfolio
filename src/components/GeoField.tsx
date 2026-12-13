import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useEffect } from 'react';

/**
 * Bauhaus-Komposition: Haarlinienraster, Dreieck und Linie. Der Oktopus selbst ist OctoStage.astro.
 * Die Formen reagieren mit unterschiedlicher Tiefe auf den Zeiger.
 * Nur sichtbar im Theme "bauhaus". Bei Reduced Motion statisch.
 */
export default function GeoField() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduce, mx, my]);

  const layer = (depth: number) => ({
    x: useTransform(sx, (v) => v * depth),
    y: useTransform(sy, (v) => v * depth),
  });
  const half = layer(25);
  const tri = layer(-70);

  return (
    <div aria-hidden="true" className="geo-field pointer-events-none absolute inset-0 hidden overflow-hidden">
      <svg className="absolute right-0 top-0 h-full w-full md:w-[58%]" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">
        {/* Haarlinien-Raster */}
        <g stroke="var(--color-line)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.18">
          {[75, 150, 225, 300, 375, 450, 525].map((v) => (
            <g key={v}>
              <line x1={v} y1="0" x2={v} y2="600" vectorEffect="non-scaling-stroke" />
              <line x1="0" y1={v} x2="600" y2={v} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </g>
        <motion.path d="M 545 8 L 590 86 L 500 86 Z" fill="none" stroke="var(--color-paper)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={tri} />
        <motion.line x1="20" y1="150" x2="110" y2="150" stroke="var(--color-paper)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={half} />
        <motion.circle cx="110" cy="150" r="5" fill="var(--color-paper)" style={half} />
      </svg>
    </div>
  );
}
