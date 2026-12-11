// The Geode mark, shared by make-icons.mjs and make-readme-banner.mjs.
// rim: #EDE6DA (stone) on dark backgrounds, #241C2E on light ones.
// The mark on a 120×120 grid: a rim, a lilac crystal ring, a dark hollow,
// a play-button crystal in three facets and an amber sparkle.
export const mark = (rim) => `
<polygon points="60,6 98,18 114,54 104,94 66,114 26,106 8,70 18,28" fill="${rim}" stroke="${rim}" stroke-width="8" stroke-linejoin="round"/>
<polygon points="60,17.9 89.6,27.2 102.1,55.3 94.3,86.5 64.7,102.1 33.5,95.9 19.4,67.8 27.2,35" fill="#B79CF0" stroke="#B79CF0" stroke-width="4" stroke-linejoin="round"/>
<polygon points="60,25.4 84.3,33.1 94.6,56.2 88.2,81.8 63.8,94.6 38.2,89.4 26.7,66.4 33.1,39.5" fill="#24163F" stroke="#24163F" stroke-width="3" stroke-linejoin="round"/>
<polygon points="47,40 47,82 58,60" fill="#6D3FE0"/>
<polygon points="47,40 84,60 58,60" fill="#D9C7FF"/>
<polygon points="47,82 84,60 58,60" fill="#9B74F7"/>
<path d="M82 30l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#FFB340"/>`;
