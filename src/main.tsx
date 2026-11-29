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
        <div style={{ padding: '2rem', color: '#e9d3a1', background: '#0b1224', minHeight: '100vh', fontFamily: 'system-ui', maxWidth: 520 }}>
          <h1>משהו נשבר בטעינה</h1>
          <p>לחצו לטעינה מחדש — זה בדרך כלל מספיק אחרי עדכון.</p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', margin: '1.25rem 0' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                background: 'linear-gradient(135deg,#e9d3a1,#b8975a)',
                color: '#101a3a',
                border: 'none',
                borderRadius: 10,
                padding: '0.7rem 1.2rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              טעינה מחדש
            </button>
            <a
              href="/"
              style={{
                color: '#e9d3a1',
                border: '1px solid rgba(233,211,161,.45)',
                borderRadius: 10,
                padding: '0.7rem 1.2rem',
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              לדף הבית
            </a>
          </div>
          <pre style={{ opacity: 0.55, whiteSpace: 'pre-wrap', fontSize: 12 }}>{this.state.err.message}</pre>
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
