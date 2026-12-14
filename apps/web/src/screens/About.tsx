import { APP_NAME, SOURCE_URL } from '@geode/shared';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { YouTubeNotice } from '../components/YouTubeNotice';
import { catalog } from '../catalog';

export function About({ onBack }: { onBack: () => void }) {
  const samples = catalog.videos.filter((v) => v.sample).length;
  return (
    <main className="screen narrow parent guide">
      <button type="button" className="btn btn-quiet" style={{ alignSelf: 'flex-start' }} onClick={onBack}>
        <Icon name="back" size={18} /> Back
      </button>
      <Logo size={64} />
      <h1>About {APP_NAME}</h1>
      <section className="section">
        <h2>What it is</h2>
        <p>
          A free, open-source video app for kids aged 10 to 14. Kids pick a short session of videos, take a puzzle break
          between them, and finish with a clear end. Every video comes from a channel people chose and is approved by a
          person. No autoplay, no recommendations, no endless feed, no streaks.
        </p>
      </section>
      <section className="section">
        <h2>Privacy</h2>
        <ul>
          <li>No accounts, no analytics, no tracking.</li>
          <li>
            Settings, the PIN (stored only as a scrambled hash), scores, daily counts and the watch history stay in this
            browser on this device. A parent can clear the history in settings.
          </li>
          <li>Videos play in YouTube’s privacy-enhanced embedded player (youtube-nocookie.com).</li>
          <li>
            The room screen also loads video pictures from YouTube’s image server (i.ytimg.com), before any video plays.
          </li>
          <li>YouTube is the only outside service {APP_NAME} talks to.</li>
        </ul>
      </section>
      <section className="section">
        <h2>YouTube</h2>
        <YouTubeNotice full />
        <p className="small">
          {APP_NAME} has no ads of its own. YouTube’s player may show YouTube’s own ads, and {APP_NAME} never blocks,
          mutes or hides them, because YouTube’s rules don’t allow it. Videos made for kids only get ads that aren’t
          based on what the viewer watches. A browser signed in to YouTube Premium may play videos without ads, though
          the privacy-enhanced player doesn’t always recognise Premium. Videos are never downloaded or stored by this
          app.
        </p>
      </section>
      <section className="section">
        <h2>The catalog</h2>
        <p>
          Every video is listed in the project’s public catalog. None has been watched from start to finish for Geode
          yet. A person chose each channel and approved each video. Then AI models read what each video says and looked
          at small pictures from it, against a written list of what {APP_NAME} doesn’t allow, and the ones that didn’t
          fit were taken out. The project’s documents explain how. Watching them is the next step.
          {samples ? ` Right now ${samples} entries are samples: placeholders that stand in for real videos.` : ''}
        </p>
      </section>
      <section className="section">
        <h2>Open source</h2>
        <p>
          {APP_NAME} is free software under the GNU Affero General Public License, version 3 or later. The catalog of
          videos and reviews is shared under Creative Commons Attribution 4.0.
        </p>
        <p>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            Get the source code and the catalog
          </a>
        </p>
      </section>
      <button type="button" className="btn btn-big" onClick={onBack}>
        Back
      </button>
    </main>
  );
}
