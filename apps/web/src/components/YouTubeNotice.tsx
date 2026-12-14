/**
 * Required by YouTube's API terms: say we use YouTube API Services, that we aren't YouTube,
 * and link Google's privacy policy. Kid screens show the short text without links so a kid
 * can't wander off to the open web; the full version with links is on the parent screens.
 */
export function YouTubeNotice({ full = false }: { full?: boolean }) {
  if (!full) {
    return <p className="small muted">Videos play in YouTube's own player. This app is not made by YouTube.</p>;
  }
  return (
    <p className="small muted">
      This app uses YouTube API Services to play videos in YouTube's embedded player. It is not made or endorsed by
      YouTube. Watching is subject to the{' '}
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
        YouTube Terms of Service
      </a>{' '}
      and the{' '}
      <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
        Google Privacy Policy
      </a>
      .
    </p>
  );
}
