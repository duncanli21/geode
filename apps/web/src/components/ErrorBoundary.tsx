import { Component, type ReactNode } from 'react';

/**
 * If something breaks while drawing a screen, show a calm plain screen with a reload button
 * instead of a blank page. Nothing about the error is sent anywhere.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="screen narrow">
        <h1>Something went wrong.</h1>
        <p>Ask a parent to reload Geode.</p>
        <button type="button" className="btn btn-big" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    );
  }
}
