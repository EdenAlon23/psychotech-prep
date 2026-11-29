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
  compact?: boolean;
  onSuccess?: () => void;
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Email/password sign-in + register — shared by Account and Settings. */
export default function AuthPanel({ user, onUserChange, onMessage, compact, onSuccess }: Props) {
  const { t } = useT();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [busy, setBusy] = useState(false);
  const settings = getSettings();

  const tell = (msg: string) => onMessage?.(msg);

  const submit = async () => {
    setFieldError('');
    if (honeypot.trim()) {
      tell(t('לא ניתן להשלים את הבקשה', 'Could not complete the request'));
      return;
    }
    if (!emailOk(email)) {
      setFieldError(t('נא להזין אימייל תקין', 'Enter a valid email'));
      return;
    }
    if (password.length < 6) {
      setFieldError(t('הסיסמה חייבת להכיל לפחות 6 תווים', 'Password must be at least 6 characters'));
      return;
    }
    if (mode === 'register' && displayName.trim().length > 80) {
      setFieldError(t('שם התצוגה ארוך מדי', 'Display name is too long'));
      return;
    }

    setBusy(true);
    const result =
      mode === 'login'
        ? await cloudLogin(email, password, honeypot)
        : await cloudRegister(email, password, displayName || settings.name || 'לומד', honeypot);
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
    <form
      className={`auth-panel${compact ? ' is-compact' : ''}`}
      id="auth"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
    >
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
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
          {t('התחברות', 'Sign in')}
        </button>
        <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
          {t('הרשמה', 'Register')}
        </button>
      </div>

      {/* Honeypot — hidden from humans, bots often fill it */}
      <label className="hp-field" htmlFor="auth-website" aria-hidden="true">
        Website
        <input
          id="auth-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </label>

      {mode === 'register' && (
        <>
          <label className="field-label" htmlFor="auth-displayName">{t('שם לתצוגה', 'Display name')}</label>
          <input
            id="auth-displayName"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="nickname"
            maxLength={80}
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
        inputMode="email"
        autoComplete="email"
        required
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
        required
        minLength={6}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <p className="muted small" style={{ marginTop: '0.35rem' }}>
        {t('לפחות 6 תווים', 'At least 6 characters')}
      </p>
      {fieldError && <p className="chip bad mt" role="alert">{fieldError}</p>}
      <button className="btn btn-gold mt btn-lg" disabled={busy} type="submit">
        {busy ? '…' : mode === 'login' ? t('התחברות', 'Sign in') : t('יצירת חשבון', 'Create account')}
      </button>
    </form>
  );
}
