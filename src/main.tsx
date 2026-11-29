import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

/**
 * Legacy HashRouter bookmarks used `#/path` or `#!/path`.
 * Force a real navigation to clean BrowserRouter paths like `/path`.
 */
(() => {
  const { hash, pathname, search } = window.location;
  if (!hash || hash === '#') return;
  if (!(hash.startsWith('#/') || hash.startsWith('#!/'))) return;
  const raw = hash.startsWith('#!') ? hash.slice(2) : hash.slice(1);
  const nextPath = raw.startsWith('/') ? raw : `/${raw}`;
  // Leftover hash on a real path — strip it.
  if (pathname !== '/' && pathname !== '') {
    window.history.replaceState(null, '', `${pathname}${search}`);
    return;
  }
  // Full navigation so BrowserRouter and caches both see the clean URL.
  window.location.replace(`${nextPath}${search}`);
})();

class RootErrorBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state: { err: Error | null } = { err: null };

  static getDerivedStateFromError(err: Error) {
    return { err };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error('PsychoTech Prep crashed', err, info);
  }

  render() {
    if (this.state.err) {
      return (
        <div style={{ padding: '2rem', color: '#e9d3a1', background: '#0b1224', minHeight: '100vh', fontFamily: 'system-ui' }}>
          <h1>משהו נשבר בטעינה</h1>
          <p>נסו רענון קשיח: Ctrl+Shift+R</p>
          <p>
            או פתחו ישירות:{' '}
            <a href="/account" style={{ color: '#e9d3a1' }}>psychotech-prep.vercel.app/account</a>
          </p>
          <pre style={{ opacity: 0.7, whiteSpace: 'pre-wrap' }}>{this.state.err.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>,
);
