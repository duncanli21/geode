import mark from '../theme/brand/mark.json';

/**
 * The Geode mark: a cracked-open stone with a play-button crystal inside.
 * Decorative wherever the name "Geode" is written next to it, so it is hidden from screen readers.
 * Its colours are fixed brand colours, except the rim: dark on light screens, stone on dark ones
 * (.logo in styles.css). The shapes are in src/theme/brand/mark.json, shared with the icon scripts.
 * See docs/brand.md.
 */
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <svg
      viewBox={`0 0 ${mark.size} ${mark.size}`}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className="logo"
    >
      {mark.full.map((s, i) => {
        const fill = s.fill === 'rim' ? 'currentColor' : s.fill;
        if (s.d) return <path key={i} d={s.d} fill={fill} />;
        return s.outline ? (
          <polygon key={i} points={s.points} fill={fill} stroke={fill} strokeWidth={s.outline} strokeLinejoin="round" />
        ) : (
          <polygon key={i} points={s.points} fill={fill} />
        );
      })}
    </svg>
  );
}
