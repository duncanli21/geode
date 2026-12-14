/**
 * Fixed lines kids hear. Each has an id so a human voice recording can replace the
 * synthetic stand-in: put public/voice/<id>.mp3 in place and list the id in RECORDED.
 * See docs/voice-lines.md.
 */
export const LINES = {
  'home.title': 'Pick a room. Then pick your videos.',
  'room.pick': 'Pick your videos. Then press Start.',
  'room.full': 'Your session is full. Press Start, or take one out.',
  'room.too-long': 'That one would make the session too long. Try a shorter video.',
  'room.long-watch': 'This session is a long watch. It can be up to 90 minutes.',
  'player.sample': 'This is a sample video. Press Finish when you are ready.',
  'player.draw-buttons': 'Pause to finish a step. Back goes back 10 seconds. Slower makes the video slower.',
  'ready.title': 'Get ready. Find what you need, then press I’m ready.',
  'ready.tip': 'Clear a space on the table.',
  'after.show-drawing': 'Show your drawing to someone at home.',
  'pause.rest': 'Stretch. Get water. Or try the puzzle.',
  'pause.time-up': 'Time is up for this session.',
  'pause.quiet': 'It is quiet time now. This session is over.',
  'puzzle.how':
    'Brain break. Move the tower to the last peg. A big disk never sits on a small one. Tap a peg to pick up its top disk, then tap where it goes.',
  'done.title': 'Session complete. Nice work.',
  'done.takeaway': 'Tell someone one cool thing you learned. Say it out loud.',
  'out.title': 'No more videos today. Time for something else.',
  'quiet.title': 'Quiet time. Videos are resting.',
  'colours.title': 'Pick your colours.',
} as const;

export type LineId = keyof typeof LINES;

/** Ids that have a recording in public/voice/. Empty until recordings exist. */
export const RECORDED: ReadonlySet<LineId> = new Set<LineId>([]);
