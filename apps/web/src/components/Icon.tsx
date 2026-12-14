const PATHS = {
  speaker: 'M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  back: 'M15 18l-6-6 6-6',
  check: 'M5 12l5 5L20 7',
  plus: 'M12 5v14M5 12h14',
  play: 'M7 4l13 8-13 8z',
  stop: 'M6 6h12v12H6z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  chat: 'M4 5h16v11H9l-5 4z',
  hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7S5 18 4 15l-1.2-3.4a1.5 1.5 0 0 1 2.8-1L8 14',
  water: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  stretch: 'M12 4a2 2 0 1 0 0 .01M5 9l7 1 7-1M12 10v5l-3 6M12 15l3 6',
  refresh: 'M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4',
  skip: 'M5 5l10 7-10 7zM19 5v14',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  tower: 'M4 20h16M12 20V6M7 17h10M8.5 14h7M10 11h4',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 19V5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  palette:
    'M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  close: 'M6 6l12 12M18 6L6 18',
  // A strip of film, for a long watch.
  film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  // Two arrows pointing back, for going back 10 seconds.
  rewind: 'M11 18l-7-6 7-6zM20 18l-7-6 7-6z',
  // A speed dial with its needle turned low, for playing slower.
  slow: 'M3 17a9 9 0 1 1 18 0M12 17l-4.5-4.5M3 17h2M19 17h2',
  // A framed picture, for showing a drawing.
  picture: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6M15 9h.01',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  path,
  size = 22,
  stroke = 'currentColor',
  width = 2,
}: {
  name?: IconName;
  path?: string;
  size?: number;
  stroke?: string;
  width?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path ?? (name ? PATHS[name] : '')} />
    </svg>
  );
}
