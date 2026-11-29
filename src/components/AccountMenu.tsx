import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCachedCloudUser, refreshCloudSession, type CloudUser } from '../services/cloud';
import { getSettings } from '../services/storage';
import { useT } from '../i18n';

/** Header account entry — always opens the Account hub (login lives there). */
export default function AccountMenu() {
  const { t } = useT();
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const name = user?.displayName || getSettings().name || '';

  useEffect(() => {
    void refreshCloudSession().then((me) => setUser(me?.user ?? null));
    const onFocus = () => {
      void refreshCloudSession().then((me) => setUser(me?.user ?? null));
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const initial = (user?.email?.[0] || name?.[0] || '?').toUpperCase();

  if (!user) {
    return (
      <Link
        to="/account"
        className="btn btn-gold btn-sm account-signin-btn"
        title={t('התחברות או הרשמה', 'Sign in or register')}
        aria-label={t('התחברות או הרשמה', 'Sign in or register')}
      >
        {t('התחברות', 'Sign in')}
      </Link>
    );
  }

  return (
    <Link
      to="/account"
      className="account-chip is-signed-in"
      title={user.email}
      aria-label={t('החשבון שלי', 'My account')}
    >
      <span className="account-avatar" aria-hidden>{initial}</span>
      <span className="account-chip-text">{t('החשבון שלי', 'My account')}</span>
    </Link>
  );
}
