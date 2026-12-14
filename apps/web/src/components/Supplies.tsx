import type { Difficulty, Supply } from '@geode/shared';
import { Icon } from './Icon';

/**
 * A picture and a word for each thing a kid might get ready before a follow-along video. Pictures
 * are drawn like the app's other icons: SVG paths on a 24×24 grid, as a stroke.
 */
export const SUPPLY_ART: Record<Supply, { label: string; path: string }> = {
  pencil: { label: 'Pencil', path: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3M4 20l1-4' },
  eraser: { label: 'Eraser', path: 'M14 4l6 6-9 9H7l-4-4zM8.5 9.5l6 6M12 19h8' },
  paper: { label: 'Paper', path: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7' },
  sharpener: { label: 'Sharpener', path: 'M5 9h14v11H5zM9 9V5h6v4M12 12.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
  pen: { label: 'Pen', path: 'M15 4l5 5L9 20H4v-5zM12 7l5 5M4 20l3-3' },
  markers: { label: 'Markers', path: 'M5 10h5v11H5zM6 10V6l1.5-3L9 6v4M14 10h5v11h-5zM15 10V6l1.5-3L18 6v4' },
  'coloured-pencils': {
    label: 'Coloured pencils',
    path: 'M4 21V8l2-5 2 5v13zM10 21V8l2-5 2 5v13zM16 21V8l2-5 2 5v13zM4 8h4M10 8h4M16 8h4',
  },
  crayons: { label: 'Crayons', path: 'M6 21V9l2.5-6L11 9v12zM6 13h5M13 21V9l2.5-6L18 9v12zM13 13h5' },
  ruler: { label: 'Ruler', path: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2' },
  paint: {
    label: 'Paint',
    path: 'M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  },
  brush: { label: 'Brush', path: 'M20 3l-8.5 8.5M11.5 11.5c-2-1-5 0-5 3 0 2-1 3.5-3.5 4.5 4.5 1 10 0 9.5-5z' },
  'water-cup': { label: 'Cup of water', path: 'M6 4h12l-2 16H8zM6.8 10h10.4' },
  scissors: {
    label: 'Scissors',
    path: 'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8.5 7.5L20 18M8.5 16.5L20 6',
  },
  glue: { label: 'Glue', path: 'M8 10h8v11H8zM10 10V7h4v3M11 7V3h2v4' },
};

export const DIFFICULTY_WORDS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  challenge: 'A challenge',
};
const DIFFICULTY_DOTS: Record<Difficulty, number> = { easy: 1, medium: 2, challenge: 3 };

/** A supply's picture, drawn bigger and a little thinner than a button icon. */
export function SupplyIcon({ supply, size = 48 }: { supply: Supply; size?: number }) {
  return <Icon path={SUPPLY_ART[supply].path} size={size} width={1.6} />;
}

/**
 * How hard a follow-along video is: a row of three dots with one, two or three filled in, and the
 * word, so it works without reading and without colour. Calm, never a score.
 */
export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  const filled = DIFFICULTY_DOTS[difficulty];
  return (
    <span className="difficulty-tag" data-testid="difficulty">
      <svg width={40} height={12} viewBox="0 0 40 12" aria-hidden="true" focusable="false">
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={6 + i * 14}
            cy={6}
            r={4.5}
            fill={i < filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.5}
          />
        ))}
      </svg>
      {DIFFICULTY_WORDS[difficulty]}
    </span>
  );
}
