/**
 * The Geode mark: a cracked-open stone with a play-button crystal inside.
 * Decorative wherever the name "Geode" is written next to it, so it is hidden from screen readers.
 * Its colours are fixed brand colours, except the rim: dark on light screens, stone on dark ones
 * (.logo in styles.css). See docs/brand.md.
 */
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" focusable="false" className="logo">
      <polygon points="60,6 98,18 114,54 104,94 66,114 26,106 8,70 18,28" fill="currentColor" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
      <polygon points="60,17.9 89.6,27.2 102.1,55.3 94.3,86.5 64.7,102.1 33.5,95.9 19.4,67.8 27.2,35" fill="#B79CF0" stroke="#B79CF0" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="60,25.4 84.3,33.1 94.6,56.2 88.2,81.8 63.8,94.6 38.2,89.4 26.7,66.4 33.1,39.5" fill="#24163F" stroke="#24163F" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="47,40 47,82 58,60" fill="#6D3FE0" />
      <polygon points="47,40 84,60 58,60" fill="#D9C7FF" />
      <polygon points="47,82 84,60 58,60" fill="#9B74F7" />
      <path d="M82 30l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#FFB340" />
    </svg>
  );
}
