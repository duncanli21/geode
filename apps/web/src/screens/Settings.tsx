import { useState, type ReactNode } from 'react';
import { hashPin, LIMITS, makeSalt, type ReadingMode, type Settings } from '@geode/shared';
import { catalog } from '../catalog';
import { PALETTES } from '../palettes';
import { Icon } from '../components/Icon';
import { PinPad } from '../components/PinPad';
import { YouTubeNotice } from '../components/YouTubeNotice';
import type { Usage } from '../db';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Check({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function Select<T extends string | number>({ id, label, value, options, onChange }: {
  id: string;
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const found = options.find(([v]) => String(v) === raw);
          if (found) onChange(found[0]);
        }}
      >
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </div>
  );
}

const READING: [ReadingMode, string, string][] = [
  ['read-to-me', 'Read to me', 'Each screen is read aloud when it opens.'],
  ['help-when-tapped', 'Help when tapped', 'Speaker buttons everywhere. Nothing plays unless tapped.'],
  ['reading-practice', 'Reading practice', 'No read-aloud. Your kid reads on their own, with an optional hint.'],
];

export function SettingsScreen({ settings: s, usage, onChange, onGiveBack, onLock, onGuide, onAbout }: {
  settings: Settings;
  usage: Usage;
  onChange: (s: Settings) => void;
  onGiveBack: () => void;
  onLock: () => void;
  onGuide: () => void;
  onAbout: () => void;
}) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...s, [k]: v });
  const [changingPin, setChangingPin] = useState<null | { first?: string; error?: string }>(null);
  const [pinSaved, setPinSaved] = useState(false);
  const [newPlayer, setNewPlayer] = useState('');
  const gamesRoom = catalog.rooms.find((r) => r.gamesRoom);

  return (
    <main className="screen narrow parent">
      <div className="row between center-y gap-12">
        <div className="col gap-8">
          <p className="muted small">Unlocked with your PIN</p>
          <h1>Parent settings</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={onLock}><Icon name="lock" size={18} /> Lock</button>
      </div>
      <p className="muted">Every setting has a default. Change only what you want. Changes save right away, on this device only.</p>

      <Section title="Reading">
        <div className="col gap-8" role="radiogroup" aria-label="Reading mode">
          {READING.map(([mode, label, help]) => (
            <label key={mode} className={`choice ${s.readingMode === mode ? 'on' : ''}`}>
              <input type="radio" name="reading" checked={s.readingMode === mode} onChange={() => set('readingMode', mode)} />
              <span><strong>{label}</strong><small>{help}</small></span>
            </label>
          ))}
        </div>
        <Select id="hint" label="Hint in practice mode" value={s.practiceHintSeconds}
          options={[[0, 'Off'], [10, 'After 10 sec'], [30, 'After 30 sec']]} onChange={(v) => set('practiceHintSeconds', v)} />
        <Check label="Larger text" checked={s.largeText} onChange={(v) => set('largeText', v)} />
        <Check label="Captions on by default" checked={s.captions} onChange={(v) => set('captions', v)} />
      </Section>

      <Section title="Look">
        <Select id="theme" label="Light or dark" value={s.theme}
          options={[['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]} onChange={(v) => set('theme', v)} />
        <Select id="palette" label="Colours" value={s.palette}
          options={PALETTES.map((p) => [p.id, p.name])} onChange={(v) => set('palette', v)} />
        <Check label="Let my kid pick the colours" checked={s.kidPicksColours} onChange={(v) => set('kidPicksColours', v)} />
      </Section>

      <Section title="Age and topics">
        <div className="seg" role="group" aria-label="Age">
          {([['10-11', '10 to 11'], ['12-14', '12 to 14']] as const).map(([band, label]) => (
            <button key={band} type="button" aria-pressed={s.ageBand === band} onClick={() => set('ageBand', band)}>{label}</button>
          ))}
        </div>
        <div className="checks-2">
          {catalog.rooms.map((r) => (
            <Check key={r.id} label={r.name} checked={s.rooms.includes(r.id)}
              onChange={(on) => set('rooms', catalog.rooms.map((x) => x.id).filter((id) => (id === r.id ? on : s.rooms.includes(id))))} />
          ))}
        </div>
        <Select id="depth" label="Depth" value={s.depth} options={[['all', 'All'], ['intro-curious', 'Intro and Curious']]} onChange={(v) => set('depth', v)} />
        {gamesRoom && catalog.games.length ? (
          <div className="col">
            <span className="label" style={{ fontWeight: 500 }}>Games in {gamesRoom.name}</span>
            <p className="muted small">Each game is checked by the community first. Turn on the ones you’re happy with.</p>
            {catalog.games.map((g) => (
              <Check key={g.id} label={g.name} checked={s.games.includes(g.id)}
                onChange={(on) => set('games', on ? [...s.games, g.id] : s.games.filter((x) => x !== g.id))} />
            ))}
          </div>
        ) : null}
      </Section>

      <Section title="Time">
        <div className="field">
          <span className="label" id="spd">Sessions per day</span>
          <div className="stepper" role="group" aria-labelledby="spd">
            <button type="button" className="btn icon-btn" aria-label="Fewer sessions" disabled={s.sessionsPerDay <= LIMITS.sessionsPerDay.min}
              onClick={() => set('sessionsPerDay', s.sessionsPerDay - 1)}>−</button>
            <output aria-live="polite">{s.sessionsPerDay}</output>
            <button type="button" className="btn icon-btn" aria-label="More sessions" disabled={s.sessionsPerDay >= LIMITS.sessionsPerDay.max}
              onClick={() => set('sessionsPerDay', s.sessionsPerDay + 1)}>+</button>
          </div>
        </div>
        <Select id="vps" label="Videos per session" value={s.videosPerSession} options={[[2, '2'], [3, '3'], [4, '4']]} onChange={(v) => set('videosPerSession', v)} />
        <Select id="max" label="Max session length" value={s.maxSessionMinutes} options={[[30, '30 min'], [45, '45 min'], [60, '60 min']]} onChange={(v) => set('maxSessionMinutes', v)} />
        <Check label="Quiet hours (no videos)" checked={s.quietHours.enabled} onChange={(v) => set('quietHours', { ...s.quietHours, enabled: v })} />
        {s.quietHours.enabled ? (
          <div className="row gap-12 wrap">
            <div className="field grow"><label htmlFor="qs">From</label>
              <input id="qs" type="time" value={s.quietHours.start} onChange={(e) => e.target.value && set('quietHours', { ...s.quietHours, start: e.target.value })} /></div>
            <div className="field grow"><label htmlFor="qe">To</label>
              <input id="qe" type="time" value={s.quietHours.end} onChange={(e) => e.target.value && set('quietHours', { ...s.quietHours, end: e.target.value })} /></div>
          </div>
        ) : null}
        <div className="field">
          <span>Today: {Math.min(usage.sessions, s.sessionsPerDay)} of {s.sessionsPerDay} sessions used</span>
          <button type="button" className="btn" disabled={usage.sessions === 0} onClick={onGiveBack}>Give one back</button>
        </div>
      </Section>

      <Section title="Breaks and after a session">
        <Check label="Puzzle between videos" checked={s.puzzles.enabled} onChange={(v) => set('puzzles', { ...s.puzzles, enabled: v })} />
        <Select id="diff" label="Puzzle difficulty" value={s.puzzles.difficulty}
          options={[['auto', 'Auto'], ['easier', 'Easier'], ['harder', 'Harder']]} onChange={(v) => set('puzzles', { ...s.puzzles, difficulty: v })} />
        <p className="muted small">Puzzles: Tower of Hanoi for now. Sudoku, chess, checkers, tangrams and mazes are coming. Puzzle time counts inside the session.</p>
        <Select id="scores" label="Scores" value={s.scores}
          options={[['off', 'Off'], ['personal-bests', 'Personal bests'], ['family', 'Family leaderboard']]} onChange={(v) => set('scores', v)} />
        {s.scores === 'family' ? (
          <div className="col gap-8">
            <span style={{ fontWeight: 500 }}>Family players</span>
            <p className="muted small">First names or nicknames. They stay on this device.</p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }} className="col gap-8">
              {s.familyPlayers.map((p) => (
                <li key={p} className="row between center-y">
                  <span>{p}</span>
                  <button type="button" className="btn btn-quiet" onClick={() => set('familyPlayers', s.familyPlayers.filter((x) => x !== p))}>Remove</button>
                </li>
              ))}
            </ul>
            {s.familyPlayers.length < LIMITS.familyPlayers ? (
              <form className="row gap-8" onSubmit={(e) => {
                e.preventDefault();
                const name = newPlayer.trim().slice(0, 20);
                if (name && !s.familyPlayers.includes(name)) set('familyPlayers', [...s.familyPlayers, name]);
                setNewPlayer('');
              }}>
                <label htmlFor="np" className="sr-only">New player name</label>
                <input id="np" className="text-input grow" value={newPlayer} onChange={(e) => setNewPlayer(e.target.value)} placeholder="Name" autoComplete="off" />
                <button type="submit" className="btn">Add</button>
              </form>
            ) : null}
          </div>
        ) : null}
        <Check label="Takeaway prompt (tell someone one thing you learned)" checked={s.takeawayPrompt} onChange={(v) => set('takeawayPrompt', v)} />
        <Check label="Try-this challenge" checked={s.challenge} onChange={(v) => set('challenge', v)} />
      </Section>

      <Section title="Videos">
        <Check label="Skip sponsor segments" checked={s.skipSponsors} onChange={(v) => set('skipSponsors', v)} />
        <p className="muted small">
          Jumps past creators’ own sponsor reads where reviewers listed them. YouTube’s ads still play as usual.
        </p>
      </Section>

      <Section title="Device">
        {changingPin ? (
          <>
            <PinPad
              key={changingPin.first ? 'confirm' : 'first'}
              label={changingPin.first ? 'Type the new PIN again' : 'Pick a new 4-digit PIN'}
              error={changingPin.error}
              onComplete={async (p) => {
                if (!changingPin.first) return setChangingPin({ first: p });
                if (p !== changingPin.first) return setChangingPin({ error: 'Those didn’t match. Try again.' });
                const salt = makeSalt();
                onChange({ ...s, pinSalt: salt, pinHash: await hashPin(p, salt) });
                setChangingPin(null);
                setPinSaved(true);
              }}
            />
            <button type="button" className="btn btn-quiet" onClick={() => setChangingPin(null)}>Cancel</button>
          </>
        ) : (
          <div className="field">
            <span>{pinSaved ? 'New PIN saved.' : 'PIN'}</span>
            <button type="button" className="btn" onClick={() => { setPinSaved(false); setChangingPin({}); }}>Change PIN</button>
          </div>
        )}
        <button type="button" className="btn" onClick={onGuide}><Icon name="shield" size={18} /> Lockdown guide for iPad and Android</button>
        <button type="button" className="btn" onClick={onAbout}><Icon name="book" size={18} /> About, privacy and YouTube</button>
      </Section>

      <YouTubeNotice full />
      <button type="button" className="btn btn-primary btn-big" onClick={onLock}><Icon name="lock" size={18} /> Lock and hand back</button>
    </main>
  );
}
