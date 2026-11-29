import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { consentAnalytics, getCookieConsent, setCookieConsent } from '../services/consent';

/** GDPR-style consent for optional analytics cookies. */
export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
  }, []);

  if (!visible) return null;

  return (
    <aside className="cookie-banner" role="dialog" aria-label="הסכמה לעוגיות">
      <div className="cookie-banner-inner">
        <p>
          אנחנו משתמשים בעוגיית התחברות הכרחית, ובמדידה אופציונלית לשיפור השירות.{' '}
          <Link to="/privacy">מדיניות פרטיות</Link>
        </p>
        <div className="row cookie-banner-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setCookieConsent('rejected');
              setVisible(false);
            }}
          >
            דחייה
          </button>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => {
              setCookieConsent('accepted');
              consentAnalytics();
              setVisible(false);
            }}
          >
            אישור
          </button>
        </div>
      </div>
    </aside>
  );
}
