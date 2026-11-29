import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

/** Older bookmarks / crawlers use #!/path; HashRouter only matches #/path. */
(() => {
  const { hash } = window.location;
  if (!hash.startsWith('#!')) return;
  const rest = hash.slice(2);
  const fixed = `#${rest.startsWith('/') ? rest : `/${rest}`}`;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${fixed}`);
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);