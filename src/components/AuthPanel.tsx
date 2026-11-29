import { useState } from 'react';
import {
  cloudLogin,
  cloudLogout,
  cloudRegister,
  getCachedCloudUser,
  pushProgress,
  type CloudUser,
} from '../services/cloud';
import { getSettings } from '../services/storage';
import { useT } from '../i18n';

type Mode = 'login' | 'register';

interface Props {
  user: CloudUser | null;
  onUserChange: (user: CloudUser | null) => void;
  onMessage?: (msg: string) => void;
  /** Compact layout for settings; full for the account hub. */
  compact?: boolean;
  /** Called after a successful login / register (before optional redirect). */
  onSuccess?: () => void;
}

/** Email/password sign-in + register — shared by Account and Settings. */
export default function AuthPanel({ user, onUserChange, onMessage, compact, onSuccess }: Props) {
  const { t } = useT();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const settings = getSettings();

  const tell = (msg: string) => onMessage?.(msg);

  const submit = async () => {
    setBusy(true);
    const result =
      mode === 'login'
        ? await cloudLogin(email, password)
        : await cloudRegister(email, password, displayName || settings.name || 'לומד');
    setBusy(false);
    if (!result.ok) {
      tell(result.error);
      return;
    }
    onUserChange(getCachedCloudUser());
    setPassword('');
    tell(
      mode === 'login'
        ? t('התחברתם ✓ הנתונים מסונכרנים לענן', 'Signed in ✓ Progress synced')
        : t('נרשמתם ✓ הגיבוי נשמר בענן', 'Registered ✓ Backup saved to cloud'),
    );
    onSuccess?.();
  };

  if (user) {
    return (
      <div className={`auth-panel${compact ? ' is-compact' : ''}`}>
        <div className="account-signed-in">
          <span className="account-hero-avatar sm" aria-hidden>
            {(user.email[0] || '?').toUpperCase()}
          </span>
          <div>
            <strong>{user.displayName || user.email}</strong>
            <p className="muted small" style={{ margin: 0 }}>{user.email}</p>
          </div>
        </div>
        <div className="row mt">
          <button
            className="btn btn-ghost"
            disabled={busy}
            type="button"
            onClick={() => {
              setBusy(true);
              void pushProgress().then((ok) => {
                setBusy(false);
                tell(ok ? t('סונכרן לענן ✓', 'Synced to cloud ✓') : t('הסנכרון נכשל', 'Sync failed'));
              });
            }}
          >
            {t('סנכרון עכשיו', 'Sync now')}
          </button>
          <button
            className="btn btn-danger"
            disabled={busy}
            type="button"
            onClick={() => {
              void cloudLogout().then(() => {
                onUserChange(null);
                tell(t('התנתקתם', 'Signed out'));
              });
            }}
          >
            {t('התנתקות', 'Sign out')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`auth-panel${compact ? ' is-compact' : ''}`} id="auth">
      {!compact && (
        <p className="muted">
          {t(
            'צרו חשבון כדי לשמור התקדמות ומנוי בין מכשירים. בלי חשבון הכל נשאר בדפדפן הזה.',
            'Create an account to keep progress and entitlements across devices. Without one, data stays in this browser.',
          )}
        </p>
      )}
      {compact && (
        <p className="muted small">
          {t(
            'צרו חשבון כדי לשמור התקדמות ומנוי בין מכשירים. בלי חשבון הכל נשאר בדפדפן.',
            'Create an account to keep progress and entitlements across devices. Without an account, data stays in this browser.',
          )}
        </p>
      )}
      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={mode === 'login' ? 'active' : ''}
          onClick={() => setMode('login')}
        >
          {t('התחברות', 'Sign in')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={mode === 'register' ? 'active' : ''}
          onClick={() => setMode('register')}
        >
          {t('הרשמה', 'Register')}
        </button>
      </div>
      {mode === 'register' && (
        <>
          <label className="field-label" htmlFor="auth-displayName">{t('שם לתצוגה', 'Display name')}</label>
          <input
            id="auth-displayName"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="nickname"
          />
        </>
      )}
      <label className="field-label mt" htmlFor="auth-email" style={{ display: 'block' }}>
        Email
      </label>
      <input
        id="auth-email"
        className="input"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <label className="field-label mt" htmlFor="auth-password" style={{ display: 'block' }}>
        {t('סיסמה', 'Password')}
      </label>
      <input
        id="auth-password"
        className="input"
        type="password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={6}
      />
      <p className="muted small" style={{ marginTop: '0.35rem' }}>
        {t('לפחות 6 תווים', 'At least 6 characters')}
      </p>
      <button
        className="btn btn-gold mt btn-lg"
        disabled={busy || !email || password.length < 6}
        type="button"
        onClick={() => void submit()}
      >
        {busy ? '…' : mode === 'login' ? t('התחברות', 'Sign in') : t('יצירת חשבון', 'Create account')}
      </button>
    </div>
  );
}
