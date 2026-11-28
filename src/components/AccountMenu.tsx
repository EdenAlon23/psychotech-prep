import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCachedCloudUser, refreshCloudSession, type CloudUser } from '../services/cloud';
import { getSettings } from '../services/storage';
import { useT } from '../i18n';

/** Compact account entry in the header — opens Settings hub. */
export default function AccountMenu() {
  const { t } = useT();
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const name = user?.displayName || getSettings().name || '';

  useEffect(() => {
    void refreshCloudSession().then((me) => setUser(me?.user ?? null));
  }, []);

  const initial = (user?.email?.[0] || name?.[0] || '?').toUpperCase();

  return (
    <Link
      to="/settings"
      className={`account-chip${user ? ' is-signed-in' : ''}`}
      title={user ? user.email : t('חשבון והגדרות', 'Account & settings')}
      aria-label={t('חשבון והגדרות', 'Account & settings')}
    >
      <span className="account-avatar" aria-hidden>{user ? initial : '👤'}</span>
      <span className="account-chip-text hide-mobile">
        {user ? t('החשבון שלי', 'My account') : t('התחברות', 'Sign in')}
      </span>
    </Link>
  );
}
