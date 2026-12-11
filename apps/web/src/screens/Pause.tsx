import { useState } from 'react';
import { continueBlock, type ActiveSession, type Settings, type TowerLevel } from '@kids-video/shared';
import { videoById } from '../catalog';
import { Icon } from '../components/Icon';
import { KidHeading, SpeakButton } from '../reading';
import { Tower } from '../puzzles/Tower';
import type { Bests } from '../db';
import type { PuzzleResult } from '../App';

/** Between videos. Nothing plays until the kid chooses. No countdown, no suggestions. */
export function PauseScreen({ session, settings, now, tower, bests, onWatchNext, onEnd, onPuzzleDone }: {
  session: ActiveSession;
  settings: Settings;
  now: Date;
  tower: TowerLevel;
  bests: Bests;
  onWatchNext: () => void;
  onEnd: () => void;
  onPuzzleDone: (r: PuzzleResult) => void;
}) {
  const [puzzleHere, setPuzzleHere] = useState(false);
  const done = session.index + 1;
  const total = session.videoIds.length;
  const next = videoById(session.videoIds[session.index + 1] ?? '');
  const block = continueBlock(session, now, settings);
  const canGoOn = !block && next;
  const showPuzzle = settings.puzzles.enabled && settings.puzzles.types.includes('tower') && (!session.puzzleUsedThisPause || puzzleHere);

  const title = `That was video ${done} of ${total}.`;
  const say = block === 'time-up'
    ? [{ text: title }, { line: 'pause.time-up' as const }]
    : block === 'quiet'
      ? [{ text: title }, { line: 'pause.quiet' as const }]
      : [{ text: title }, { line: 'pause.rest' as const }, ...(next ? [{ text: `Next up: ${next.title}.` }] : [])];

  return (
    <main className="screen">
      <KidHeading sayKey={`pause-${session.index}-${block}`} say={say}>Pause</KidHeading>
      <div className="split">
        <div className="col gap-24">
          <div className="card col gap-16">
            <p style={{ fontSize: '1.25rem', fontWeight: 600 }}>{title}</p>
            {block ? (
              <p className="notice">{block === 'quiet' ? 'It’s quiet time now. This session is over.' : 'Time is up for this session.'}</p>
            ) : (
              <div className="rest-ideas" aria-label="Ideas for the break">
                <span className="rest-idea"><Icon name="stretch" size={20} /> Stretch</span>
                <span className="rest-idea"><Icon name="water" size={20} /> Get water</span>
                {showPuzzle ? <span className="rest-idea"><Icon name="tower" size={20} /> Puzzle</span> : null}
              </div>
            )}
            {canGoOn ? (
              <div className="row gap-12 center-y">
                <p className="muted grow">Next up: <strong style={{ color: 'var(--ink)' }}>{next.title}</strong></p>
                <SpeakButton say={{ text: `Next up: ${next.title}.` }} label="Read aloud: next video" />
              </div>
            ) : null}
            <div className="row gap-12 wrap">
              {canGoOn ? (
                <button type="button" className="btn btn-primary btn-big" onClick={onWatchNext}>
                  <Icon name="play" size={20} /> Watch next
                </button>
              ) : null}
              <button type="button" className={`btn btn-big ${canGoOn ? '' : 'btn-primary'}`} onClick={onEnd}>
                <Icon name="stop" size={18} /> {canGoOn ? 'End session' : 'Finish'}
              </button>
            </div>
          </div>
        </div>
        {showPuzzle && !block ? (
          <Tower
            key={session.index}
            disks={tower.disks}
            scores={settings.scores}
            players={settings.familyPlayers}
            bests={bests}
            onDone={(r) => {
              setPuzzleHere(true);
              onPuzzleDone(r);
            }}
          />
        ) : null}
      </div>
    </main>
  );
}
