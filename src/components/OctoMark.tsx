import { OCTO } from '../data/octopus';

/**
 * Logo: Lime-Kreis mit dem Oktopus als dunkle Silhouette.
 * Die Silhouette nutzt --color-on-lime und bleibt so in allen Themes dunkel und kontrastreich.
 * Größe über className. target markiert das Nav-Logo als Landeplatz des Hero-Oktopus.
 */
export default function OctoMark({ className = '', title, target = false }: { className?: string; title?: string; target?: boolean }) {
  const [cx, cy, r] = OCTO.hub;
  return (
    <svg viewBox="0 0 100 100" className={className} data-octo-mark={target ? '' : undefined} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="50" cy="50" r="50" fill="var(--color-lime)" />
      <g fill="var(--color-on-lime)">
        <circle cx={cx} cy={cy} r={r} />
        {OCTO.arms.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}
