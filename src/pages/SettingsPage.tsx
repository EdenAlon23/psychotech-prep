import { useEffect, useState } from 'react';
import {
  cloudLogin,
  cloudLogout,
  cloudRegister,
  getCachedCloudUser,
  pushProgress,
  refreshCloudSession,
  type CloudUser,
} from '../services/cloud';
import { exportAll, getSettings, importAll, resetAll, saveSettings } from '../services/storage';
import { useT } from '../i18n';

export default function SettingsPage() {
  const [settings, setSettings] = useState(getSettings());
  const [msg, setMsg] = useState('');
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const { t } = useT();

  useEffect(() => {
    void refreshCloudSession().then((me) => setUser(me?.user ?? null));
  }, []);

  const download = () => {
    const blob = new Blob([exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `psychotech-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (file: File) => {
    try {
      importAll(await file.text());
      setMsg(t('הנתונים יובאו בהצלחה ✓', 'Data imported ✓'));
      if (user) void pushProgress();
    } catch (e) {
      setMsg(`${t('שגיאה בייבוא', 'Import failed')}: ${(e as Error).message}`);
    }
  };

  const submitAuth = async () => {
    setBusy(true);
    const result =
      mode === 'login'
        ? await cloudLogin(email, password)
        : await cloudRegister(email, password, displayName || settings.name || 'לומד');
    setBusy(false);
    if (!result.ok) {
      setMsg(result.error);
      return;
    }
    setUser(getCachedCloudUser());
    setPassword('');
    setMsg(
      mode === 'login'
        ? t('התחברתם ✓ הנתונים מסונכרנים לענן', 'Signed in ✓ Progress synced')
        : t('נרשמתם ✓ הגיבוי נשמר בענן', 'Registered ✓ Backup saved to cloud'),
    );
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-head"><h1>⚙️ {t('הגדרות', 'Settings')}</h1></div>
      <div className="card">
        <label htmlFor="name">{t('שם (אופציונלי)', 'Name (optional)')}</label>
        <input id="name" type="text" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} />
        <label htmlFor="date" className="mt" style={{ display: 'block' }}>{t('תאריך המבחן', 'Exam date')}</label>
        <input id="date" type="date" value={settings.examDate} onChange={(e) => setSettings({ ...settings, examDate: e.target.value })} />
        <button className="btn mt" onClick={() => { saveSettings(settings); setMsg(t('נשמר ✓', 'Saved ✓')); }}>{t('שמור', 'Save')}</button>
      </div>

      <div className="card">
        <h2>{t('חשבון וענן', 'Account & cloud')}</h2>
        {user ? (
          <>
            <p className="muted small">
              {t('מחוברים כ־', 'Signed in as ')}
              <strong>{user.email}</strong>
            </p>
            <div className="row">
              <button
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void pushProgress().then((ok) => {
                    setBusy(false);
                    setMsg(ok ? t('סונכרן לענן ✓', 'Synced to cloud ✓') : t('הסנכרון נכשל', 'Sync failed'));
                  });
                }}
              >
                {t('סנכרון עכשיו', 'Sync now')}
              </button>
              <button
                className="btn btn-danger"
                disabled={busy}
                onClick={() => {
                  void cloudLogout().then(() => {
                    setUser(null);
                    setMsg(t('התנתקתם', 'Signed out'));
                  });
                }}
              >
                {t('התנתקות', 'Sign out')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted small">
              {t(
                'צרו חשבון כדי לשמור התקדמות ומנוי בין מכשירים (Neon). בלי חשבון הכל נשאר בדפדפן.',
                'Create an account to keep progress and entitlements across devices (Neon). Without an account, data stays in this browser.',
              )}
            </p>
            <div className="row" style={{ marginBottom: 8 }}>
              <button className={`btn ${mode === 'login' ? '' : 'btn-ghost'}`} type="button" onClick={() => setMode('login')}>
                {t('התחברות', 'Sign in')}
              </button>
              <button className={`btn ${mode === 'register' ? '' : 'btn-ghost'}`} type="button" onClick={() => setMode('register')}>
                {t('הרשמה', 'Register')}
              </button>
            </div>
            {mode === 'register' && (
              <>
                <label htmlFor="displayName">{t('שם לתצוגה', 'Display name')}</label>
                <input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </>
            )}
            <label htmlFor="email" className="mt" style={{ display: 'block' }}>Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label htmlFor="password" className="mt" style={{ display: 'block' }}>{t('סיסמה', 'Password')}</label>
            <input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="btn mt" disabled={busy || !email || password.length < 6} onClick={() => void submitAuth()}>
              {busy ? '…' : mode === 'login' ? t('התחברות', 'Sign in') : t('הרשמה', 'Register')}
            </button>
          </>
        )}
      </div>

      <div className="card">
        <h2>{t('גיבוי ושחזור', 'Backup and restore')}</h2>
        <p className="muted small">
          {t(
            'אפשר גם לייצא קובץ ידני. עם חשבון, הסנכרון לענן הוא מקור האמת.',
            'You can still export a file manually. With an account, cloud sync is the source of truth.',
          )}
        </p>
        <div className="row">
          <button className="btn btn-ghost" onClick={download}>⬇ {t('ייצוא', 'Export')}</button>
          <label className="btn btn-ghost">
            ⬆ {t('ייבוא', 'Import')}
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <button className="btn btn-danger" onClick={() => { if (window.confirm(t('למחוק את כל הנתונים? לא ניתן לשחזר.', 'Delete all data? This cannot be undone.'))) { resetAll(); setMsg(t('כל הנתונים נמחקו', 'All data deleted')); } }}>
            {t('איפוס', 'Reset')}
          </button>
        </div>
      </div>
      {msg && <p className="chip primary mt">{msg}</p>}
    </div>
  );
}
