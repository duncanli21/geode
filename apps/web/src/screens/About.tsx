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
        <p>A free, open-source video app for kids aged 10 to 14. Kids pick a short session of reviewed videos, take a puzzle break between them, and finish with a clear end. No autoplay, no recommendations, no endless feed, no streaks.</p>
      </section>
      <section className="section">
        <h2>Privacy</h2>
        <ul>
          <li>No accounts, no ads, no analytics, no tracking.</li>
          <li>Settings, the PIN (stored only as a scrambled hash), scores and daily counts stay in this browser on this device.</li>
          <li>The only outside service is YouTube’s player, which loads when a video plays. It uses YouTube’s privacy-enhanced mode (youtube-nocookie.com). Video pictures on the cards come from YouTube’s image server.</li>
        </ul>
      </section>
      <section className="section">
        <h2>YouTube</h2>
        <YouTubeNotice full />
        <p className="small">YouTube’s own ads are never blocked or hidden. Videos are never downloaded or stored by this app.</p>
      </section>
      <section className="section">
        <h2>The catalog</h2>
        <p>Videos are hand-picked and listed in the project’s public catalog.{samples ? ` Right now ${samples} entries are samples: placeholders until real reviewed videos are added.` : ''}</p>
      </section>
      <section className="section">
        <h2>Open source</h2>
        <p>
          {APP_NAME} is free software under the GNU Affero General Public License, version 3 or later. The catalog of
          videos and reviews is shared under Creative Commons Attribution 4.0.
        </p>
        <p>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">Get the source code and the catalog</a>
        </p>
      </section>
      <button type="button" className="btn btn-big" onClick={onBack}>Back</button>
    </main>
  );
}
