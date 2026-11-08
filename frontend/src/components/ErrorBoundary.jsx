import { Component } from 'react';

/** Stops a crash in one page from blanking the whole site; resets when the route changes (via `key`). */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(err) { console.error('[page error]', err); }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-[60vh] place-items-center p-6 text-center">
        <div className="max-w-md">
          <p className="font-serif text-2xl">This page could not be shown</p>
          <p className="mt-2 text-sm text-stone-600">Please try again. If it keeps happening, the website may be having trouble reaching its server.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button className="btn-dark" onClick={() => window.location.reload()}>Reload</button>
            <a className="btn-outline" href="/">Go to home</a>
          </div>
        </div>
      </div>
    );
  }
}
