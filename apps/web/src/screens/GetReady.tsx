import { useState } from 'react';
import type { PlayItem, Room, Supply } from '@geode/shared';
import { Icon } from '../components/Icon';
import { RoomIcon } from '../components/RoomIcon';
import { DifficultyTag, DIFFICULTY_WORDS, SUPPLY_ART, SupplyIcon } from '../components/Supplies';
import { KidHeading } from '../components/KidHeading';
import { SpeakButton } from '../components/SpeakButton';
import { useReading } from '../speech/reading';
import { speak } from '../speech/speech';

/** "pencil, eraser and paper". */
function listWords(words: string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/**
 * Before a follow-along video (like a draw-along): one big picture card for each thing to fetch.
 * Tapping a card reads its name and ticks it off. Ticking is only a help: "I’m ready" always
 * works, whatever is ticked, and nothing is remembered.
 */
export function GetReady({
  video,
  room,
  step,
  onReady,
}: {
  video: PlayItem & { supplies: Supply[] };
  room: Room;
  /** "Video 1 of 3". */
  step: string;
  onReady: () => void;
}) {
  const { mode } = useReading();
  const [got, setGot] = useState<Set<Supply>>(new Set());
  const names = video.supplies.map((s) => SUPPLY_ART[s].label.toLowerCase());
  const level = video.difficulty ? ` This one is ${DIFFICULTY_WORDS[video.difficulty].toLowerCase()}.` : '';

  const tap = (s: Supply) => {
    // Reading practice leaves the reading to the kid, like the speaker buttons it hides.
    if (mode !== 'reading-practice') speak({ text: SUPPLY_ART[s].label });
    const next = new Set(got);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    setGot(next);
  };

  return (
    <main className="screen">
      <div className="top-bar">
        <div className="row gap-16 center-y">
          <RoomIcon room={room} size={48} iconSize={26} radius={12} />
          <KidHeading
            sayKey={`ready-${video.id}`}
            say={[{ line: 'ready.title' }, { text: `${video.title}. You need ${listWords(names)}.${level}` }]}
            sub={`${step} · ${video.title}`}
          >
            Get ready
          </KidHeading>
        </div>
        {video.difficulty ? <DifficultyTag difficulty={video.difficulty} /> : null}
      </div>

      <ul className="supply-grid" aria-label="What you need">
        {video.supplies.map((s) => {
          const on = got.has(s);
          return (
            <li key={s}>
              <button
                type="button"
                className={`supply-card ${on ? 'got' : ''}`}
                aria-pressed={on}
                onClick={() => tap(s)}
              >
                <SupplyIcon supply={s} />
                <span className="supply-name">{SUPPLY_ART[s].label}</span>
                <span className="supply-tick" aria-hidden="true">
                  {on ? (
                    <>
                      <Icon name="check" size={16} /> Got it
                    </>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="card prompt-card">
        <span className="prompt-icon">
          <Icon name="hand" />
        </span>
        <p className="grow" style={{ margin: 0, alignSelf: 'center' }}>
          Clear a space on the table.
        </p>
        <SpeakButton say={{ line: 'ready.tip' }} label="Read aloud: clear a space" />
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary btn-big" onClick={onReady}>
          <Icon name="play" size={20} /> I’m ready
        </button>
      </div>
    </main>
  );
}
