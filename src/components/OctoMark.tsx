import { OCTO } from '../data/octopus';

/**
 * Logo: Lime-Kreis mit dem Oktopus als dunkle Silhouette.
 * Die Silhouette nutzt --color-on-lime und bleibt so in allen Themes dunkel und kontrastreich.
 * Größe über className.
 */
export default function OctoMark({ className = '', title }: { className?: string; title?: string }) {
  const [cx, cy, r] = OCTO.hub;
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="50" cy="50" r="50" fill="var(--color-lime)" />
      <g fill="var(--color-on-lime)">
        <circle cx={cx} cy={cy} r={r} />
        {OCTO.arms.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}
