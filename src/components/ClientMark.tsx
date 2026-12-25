import { MARKS } from '@/lib/marks';

/** A client's logo mark. `tile` sets it on their brand colour, filling whatever box it is placed in. */
export default function ClientMark({ slug, tile = false, className = '' }: { slug: string; tile?: boolean; className?: string }) {
  const mark = MARKS[slug];
  const svg = (
    <svg
      viewBox={`0 0 ${mark.width} ${mark.height}`}
      className={tile ? 'h-[56%] w-[56%]' : className}
      fill={tile ? mark.fg : 'currentColor'}
      fillRule="evenodd"
      aria-hidden
    >
      <path d={mark.d} />
    </svg>
  );
  if (!tile) return svg;
  return (
    <span className={`grid place-items-center ${className}`} style={{ background: mark.bg }}>
      {svg}
    </span>
  );
}
