const KEY = 'pp.cookieConsent.v1';

export type CookieConsent = 'accepted' | 'rejected';

export function getCookieConsent(): CookieConsent | null {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'accepted' || v === 'rejected') return v;
  } catch {
    /* ignore */
  }
  return null;
}

export function setCookieConsent(value: CookieConsent): void {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('pp:consent', { detail: value }));
}

export function analyticsAllowed(): boolean {
  return getCookieConsent() === 'accepted';
}

/** Optional GA (measurement ID from env) — only after explicit accept. */
export function consentAnalytics(): void {
  const id = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!id || getCookieConsent() !== 'accepted') return;
  if (document.getElementById('pp-ga')) return;

  const s = document.createElement('script');
  s.id = 'pp-ga';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);

  const boot = document.createElement('script');
  boot.id = 'pp-ga-boot';
  boot.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', ${JSON.stringify(id)}, { anonymize_ip: true });
  `;
  document.head.appendChild(boot);
}

export function initAnalyticsIfAllowed(): void {
  if (getCookieConsent() === 'accepted') consentAnalytics();
}
