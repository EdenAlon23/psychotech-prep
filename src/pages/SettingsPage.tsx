import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EXAM_BY_ID } from '../data/exams';
import type { ExamId } from '../data/exams';
import {
  cloudLogin,
  cloudLogout,
  cloudRegister,
  getCachedCloudUser,
  pushProgress,
  refreshCloudSession,
  type CloudUser,
} from '../services/cloud';
import {
  activateExamTrack,
  addExamTrack,
  availableExamsToAdd,
  listExamTracks,
  removeExamTrack,
  updateExamTrack,
  type ExamTrack,
} from '../services/examTracks';
import { currentPlan, getLicense, paywallEnabled } from '../services/entitlements';
import { paymentsSummary } from '../services/paymentsReady';
import { getProfile } from '../services/profile';
import { exportAll, getSettings, importAll, resetAll, saveSettings } from '../services/storage';
import { useT } from '../i18n';

export default function SettingsPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(getSettings());
  const [msg, setMsg] = useState('');
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [tracks, setTracks] = useState<ExamTrack[]>(() => listExamTracks());
  const [activeExamId, setActiveExamId] = useState<ExamId | undefined>(() => getProfile()?.examId);
  const { t, locale } = useT();
  const plan = currentPlan();
  const license = getLicense();
  const available = availableExamsToAdd();
  const payments = paymentsSummary();

  const refreshTracks = () => {
    setTracks(listExamTracks());
    setActiveExamId(getProfile()?.examId);
  };

  useEffect(() => {
    void refreshCloudSession().then((me) => setUser(me?.user ?? null));
    const scrollExams = () => {
      if (window.location.hash === '#exams') {
        document.getElementById('exams')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    scrollExams();
    window.addEventListener('hashchange', scrollExams);
    const onChange = () => refreshTracks();
    window.addEventListener('pp:tracks', onChange);
    window.addEventListener('pp:profile', onChange);
    return () => {
      window.removeEventListener('hashchange', scrollExams);
      window.removeEventListener('pp:tracks', onChange);
      window.removeEventListener('pp:profile', onChange);
    };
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
      refreshTracks();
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

  const activate = (id: ExamId) => {
    activateExamTrack(id);
    refreshTracks();
    setMsg(t(`עברתם ל${EXAM_BY_ID[id].nameShort}`, `Switched to ${EXAM_BY_ID[id].nameShort}`));
    navigate('/');
  };

  const add = (id: ExamId) => {
    addExamTrack(id);
    activateExamTrack(id);
    refreshTracks();
    navigate(`/start?exam=${id}`);
  };

  const remove = (id: ExamId) => {
    removeExamTrack(id);
    refreshTracks();
    setMsg(t('המסלול הוסר', 'Track removed'));
  };

  const initial = (user?.email?.[0] || settings.name?.[0] || '✦').toUpperCase();

  return (
    <div className="settings-hub stack">
      <section className="account-hero rise">
        <div className="account-hero-main">
          <span className="account-hero-avatar" aria-hidden>{initial}</span>
          <div>
            <p className="hero-eyebrow">✦ {t('ניהול חשבון', 'Account hub')}</p>
            <h1 className="display" style={{ margin: 0, color: '#fff' }}>
              {user
                ? (user.displayName || settings.name || t('החשבון שלי', 'My account'))
                : t('ברוכים הבאים', 'Welcome')}
            </h1>
            <p className="account-hero-sub">
              {user
                ? user.email
                : t('התחברו לסנכרון בין מכשירים, או נהלו מסלולי מבחן מקומית.', 'Sign in to sync across devices, or manage exam tracks locally.')}
            </p>
            <div className="row" style={{ marginTop: '0.75rem' }}>
              {paywallEnabled() && (
                <span className="chip" style={{ background: 'rgba(233,211,161,.15)', color: '#e9d3a1', borderColor: 'rgba(233,211,161,.35)' }}>
                  {t('מסלול', 'Plan')}: {plan}
                  {license?.validUntil ? ` · ${new Date(license.validUntil).toLocaleDateString(locale)}` : ''}
                </span>
              )}
              <Link className="btn btn-sm btn-gold" to="/upgrade">{t('מסלולים ←', 'Plans →')}</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="exams" className="card settings-section rise rise-1">
        <div className="row spread">
          <div>
            <h2 className="display" style={{ margin: 0 }}>{t('המבחנים שלי', 'My exams')}</h2>
            <p className="muted small" style={{ marginBottom: 0 }}>
              {t('אפשר להתכונן למספר מבחנים במקביל ולהחליף ביניהם בלי לאבד יעדים.', 'Prep for several exams at once and switch without losing goals.')}
            </p>
          </div>
          <Link className="btn btn-sm btn-ghost" to="/start">{t('הגדרה מלאה', 'Full setup')}</Link>
        </div>

        <div className="track-grid stagger">
          {tracks.map((tr) => {
            const meta = EXAM_BY_ID[tr.examId];
            const currentlyActive = activeExamId === tr.examId;
            return (
              <article key={tr.examId} className={`track-card lift${currentlyActive ? ' is-active' : ''}`}>
                <div className="track-card-top">
                  <span className="track-card-icon">{meta.icon}</span>
                  <div className="grow">
                    <h3 style={{ margin: 0 }}>{meta.nameShort}</h3>
                    <p className="small muted" style={{ margin: 0 }}>{meta.org}</p>
                  </div>
                  {currentlyActive && <span className="chip good">{t('פעיל', 'Active')}</span>}
                </div>
                <div className="track-fields">
                  <label className="field-label small">
                    {t('תאריך מבחן', 'Exam date')}
                    <input
                      className="input"
                      type="date"
                      value={tr.testDate}
                      onChange={(e) => {
                        updateExamTrack(tr.examId, { testDate: e.target.value });
                        refreshTracks();
                      }}
                    />
                  </label>
                  <label className="field-label small">
                    {t('יעד', 'Target')}
                    <input
                      className="input"
                      type="number"
                      value={tr.target ?? ''}
                      min={meta.score.min}
                      max={meta.score.max}
                      step={meta.score.step}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        updateExamTrack(tr.examId, { target: Number.isFinite(n) ? n : null });
                        refreshTracks();
                      }}
                    />
                  </label>
                </div>
                <div className="row track-card-actions">
                  {currentlyActive ? (
                    <button type="button" className="btn btn-sm" onClick={() => navigate('/')}>
                      {t('לתוכנית ←', 'To plan →')}
                    </button>
                  ) : (
                    <>
                      <button type="button" className="btn btn-sm btn-gold" onClick={() => activate(tr.examId)}>
                        {t('הפעלה', 'Activate')}
                      </button>
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => remove(tr.examId)}>
                        {t('הסרה', 'Remove')}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {tracks.length === 0 && (
          <p className="muted mt">{t('עדיין אין מסלולים — הוסיפו מבחן למטה או התחילו בהגדרה מלאה.', 'No tracks yet — add an exam below or start full setup.')}</p>
        )}

        {available.length > 0 && (
          <div className="mt">
            <h3 className="display" style={{ fontSize: '1.05rem' }}>{t('הוספת מבחן', 'Add an exam')}</h3>
            <div className="exam-switcher-add-grid">
              {available.map((id) => {
                const meta = EXAM_BY_ID[id];
                return (
                  <button key={id} type="button" className="exam-switcher-add-card" onClick={() => add(id)}>
                    <span>{meta.icon}</span>
                    <b>{meta.nameShort}</b>
                    <span className="small muted">{meta.audience}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="card settings-section">
        <h2 className="display">{t('תשלומים', 'Payments')}</h2>
        <p className="muted small">
          {t(
            'Lemon Squeezy + Neon. מדריך מלא ב־docs/PAYMENTS.md. הדביקו קישורי checkout ב־Vercel env.',
            'Lemon Squeezy + Neon. Full guide in docs/PAYMENTS.md. Paste checkout links into Vercel env.',
          )}
        </p>
        <div className="row">
          <span className={`chip ${payments.paywallOn ? 'good' : 'warn'}`}>
            Paywall: {payments.paywallOn ? 'on' : 'off'}
          </span>
          <span className={`chip ${payments.configured === payments.total ? 'good' : 'warn'}`}>
            Checkout: {payments.configured}/{payments.total}
          </span>
        </div>
        {payments.missing.length > 0 && (
          <p className="small muted mt" style={{ marginBottom: 0 }}>
            {t('חסרים קישורי רכישה ל־', 'Missing checkout URLs for ')}
            <code dir="ltr">{payments.missing.slice(0, 6).join(', ')}{payments.missing.length > 6 ? '…' : ''}</code>
          </p>
        )}
        <div className="row mt">
          <Link className="btn btn-sm btn-gold" to="/upgrade">{t('לעמוד המסלולים', 'Pricing page')}</Link>
        </div>
      </section>

      <section className="card settings-section">
        <h2 className="display">{t('פרופיל מקומי', 'Local profile')}</h2>
        <label className="field-label" htmlFor="name">{t('שם לתצוגה', 'Display name')}</label>
        <input
          id="name"
          className="input"
          type="text"
          value={settings.name}
          onChange={(e) => setSettings({ ...settings, name: e.target.value })}
        />
        <button
          className="btn mt"
          type="button"
          onClick={() => {
            saveSettings(settings);
            setMsg(t('נשמר ✓', 'Saved ✓'));
          }}
        >
          {t('שמור', 'Save')}
        </button>
      </section>

      <section className="card settings-section">
        <h2 className="display">{t('חשבון וענן', 'Account & cloud')}</h2>
        {user ? (
          <>
            <div className="account-signed-in">
              <span className="account-hero-avatar sm">{(user.email[0] || '?').toUpperCase()}</span>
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
                    setMsg(ok ? t('סונכרן לענן ✓', 'Synced to cloud ✓') : t('הסנכרון נכשל', 'Sync failed'));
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
                'צרו חשבון כדי לשמור התקדמות ומנוי בין מכשירים. בלי חשבון הכל נשאר בדפדפן.',
                'Create an account to keep progress and entitlements across devices. Without an account, data stays in this browser.',
              )}
            </p>
            <div className="auth-tabs">
              <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
                {t('התחברות', 'Sign in')}
              </button>
              <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
                {t('הרשמה', 'Register')}
              </button>
            </div>
            {mode === 'register' && (
              <>
                <label className="field-label" htmlFor="displayName">{t('שם לתצוגה', 'Display name')}</label>
                <input id="displayName" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </>
            )}
            <label className="field-label mt" htmlFor="email" style={{ display: 'block' }}>Email</label>
            <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className="field-label mt" htmlFor="password" style={{ display: 'block' }}>{t('סיסמה', 'Password')}</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="btn btn-gold mt" disabled={busy || !email || password.length < 6} type="button" onClick={() => void submitAuth()}>
              {busy ? '…' : mode === 'login' ? t('התחברות', 'Sign in') : t('הרשמה', 'Register')}
            </button>
          </>
        )}
      </section>

      <section className="card settings-section">
        <h2 className="display">{t('גיבוי ושחזור', 'Backup and restore')}</h2>
        <p className="muted small">
          {t(
            'אפשר גם לייצא קובץ ידני. עם חשבון, הסנכרון לענן הוא מקור האמת.',
            'You can still export a file manually. With an account, cloud sync is the source of truth.',
          )}
        </p>
        <div className="row">
          <button className="btn btn-ghost" type="button" onClick={download}>⬇ {t('ייצוא', 'Export')}</button>
          <label className="btn btn-ghost">
            ⬆ {t('ייבוא', 'Import')}
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          </label>
          <button
            className="btn btn-danger"
            type="button"
            onClick={() => {
              if (window.confirm(t('למחוק את כל הנתונים? לא ניתן לשחזר.', 'Delete all data? This cannot be undone.'))) {
                resetAll();
                refreshTracks();
                setMsg(t('כל הנתונים נמחקו', 'All data deleted'));
              }
            }}
          >
            {t('איפוס', 'Reset')}
          </button>
        </div>
      </section>

      {msg && <p className="chip primary">{msg}</p>}
    </div>
  );
}
