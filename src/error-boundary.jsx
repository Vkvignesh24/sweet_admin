import React from 'react';
export class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error('Page rendering failed', error);
  }
  render() {
    return this.state.failed ? (
      <main className="state" role="alert">
        <h1>Something went wrong</h1>
        <p>Reload the page to try again.</p>
        <button className="btn" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
