import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

/**
 * Legacy HashRouter bookmarks used `#/path` or `#!/path`.
 * Rewrite once to clean BrowserRouter paths like `/path`.
 */
(() => {
  const { hash, pathname, search } = window.location;
  if (!hash || hash === '#') return;
  if (!(hash.startsWith('#/') || hash.startsWith('#!/'))) return;
  const raw = hash.startsWith('#!') ? hash.slice(2) : hash.slice(1);
  const next = raw.startsWith('/') ? raw : `/${raw}`;
  // Avoid clobbering a real path that already exists alongside a leftover hash.
  if (pathname !== '/' && pathname !== '') {
    window.history.replaceState(null, '', `${pathname}${search}`);
    return;
  }
  window.history.replaceState(null, '', next);
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
