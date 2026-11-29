import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthPanel from '../components/AuthPanel';
import PageMeta from '../components/PageMeta';
import { EXAM_BY_ID, EXAMS } from '../data/exams';
import { attemptScore, estimatedLevel, sectionStats } from '../services/analytics';
import {
  activateExamTrack,
  addExamTrack,
  availableExamsToAdd,
  listExamTracks,
  removeExamTrack,
  type ExamTrack,
} from '../services/examTracks';
import { getCachedCloudUser, refreshCloudSession, type CloudUser } from '../services/cloud';
import { funnelPath, resolveFunnel, sanitizeNext } from '../services/funnel';
import { currentExam, getProfile } from '../services/profile';
import { getAttempts } from '../services/storage';
import { currentPlan, paywallEnabled } from '../services/entitlements';
import { useT } from '../i18n';

/** User hub: sign-in, multi-exam prep tracks, and personal analytics. */
export default function AccountPage() {
  const { t, locale } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const [tracks, setTracks] = useState<ExamTrack[]>(() => listExamTracks());
  const [msg, setMsg] = useState('');
  const attempts = useMemo(() => getAttempts(), []);
  const exam = currentExam();
  const plan = currentPlan(exam.id);
  const nextAfterAuth = sanitizeNext(params.get('next'), '/start');
  const stats = useMemo(() => sectionStats(attempts), [attempts]);
  const totals = useMemo(() => {
    let total = 0;
    let correct = 0;
    for (const s of Object.values(stats)) {
      total += s.total;
      correct += s.correct;
    }
    return { total, correct, accuracy: total ? correct / total : 0 };
  }, [stats]);
  const sims = useMemo(() => attempts.filter((a) => a.mode === 'simulation'), [attempts]);
  const byDifficulty = useMemo(() => {
    const bag: Record<1 | 2 | 3, { t: number; c: number }> = { 1: { t: 0, c: 0 }, 2: { t: 0, c: 0 }, 3: { t: 0, c: 0 } };
    for (const a of attempts) {
      for (const ans of a.answers) {
        const d = ans.difficulty as 1 | 2 | 3;
        bag[d].t += 1;
        if (ans.correct) bag[d].c += 1;
      }
    }
    return bag;
  }, [attempts]);

  useEffect(() => {
    void refreshCloudSession().then((me) => setUser(me?.user ?? null));
    setTracks(listExamTracks());
  }, []);

  const refresh = () => setTracks(listExamTracks());
  const initial = (user?.email?.[0] || '?').toUpperCase();

  return (
    <div className="stack settings-hub" style={{ maxWidth: 860 }}>
      <PageMeta
        title={t('חשבון', 'Account')}
        description={t(
          'התחברות, ניהול מבחנים והתקדמות בענן ב־PsychoTech Prep.',
          'Sign in, manage exams, and sync progress in PsychoTech Prep.',
        )}
        path="/account"
      />
      <section className="account-hero rise">
        <div className="account-hero-main">
          <span className="account-hero-avatar" aria-hidden>{user ? initial : '✦'}</span>
          <div>
            <p className="hero-eyebrow">✦ {t('חשבון', 'Account')}</p>
            <h1 className="display" style={{ margin: 0, color: '#fff' }}>
              {user
                ? (user.displayName || t('החשבון שלי', 'My account'))
                : t('התחברות / הרשמה', 'Sign in / Register')}
            </h1>
            <p className="account-hero-sub">
              {user
                ? user.email
                : t(
                    'שמרו התקדמות בענן, נהלו כמה מבחנים, ושדרגו כשאתם מוכנים.',
                    'Save progress in the cloud, manage several exams, and upgrade when you are ready.',
                  )}
            </p>
            <div className="row" style={{ marginTop: '0.75rem' }}>
              {paywallEnabled() && (
                <span
                  className="chip"
                  style={{ background: 'rgba(233,211,161,.15)', color: '#e9d3a1', borderColor: 'rgba(233,211,161,.35)' }}
                >
                  {t('מסלול', 'Plan')}: {plan}
                </span>
              )}
              <Link className="btn btn-sm btn-gold" to="/upgrade">{t('מסלולים ←', 'Plans →')}</Link>
              <Link className="btn btn-sm btn-ghost-light" to="/settings">{t('הגדרות', 'Settings')}</Link>
            </div>
          </div>
        </div>
      </section>

      {!user && (
        <section className="card funnel-rail rise">
          <ol className="funnel-steps">
            <li className="is-active"><b>1</b> {t('התחברות', 'Sign in')}</li>
            <li><b>2</b> {t('בחירת מבחן', 'Pick exam')}</li>
            <li><b>3</b> {t('בחירת מסלול', 'Pick plan')}</li>
            <li><b>4</b> {t('תרגול', 'Practice')}</li>
          </ol>
          <p className="muted small" style={{ margin: 0 }}>
            {t('אחרי ההתחברות נעבור יחד לבחירת המבחן והמסלול.', 'After sign-in we continue to exam and plan selection.')}
          </p>
        </section>
      )}

      <section className="card settings-section rise rise-1">
        <h2 className="display" style={{ marginTop: 0 }}>{t('חשבון וענן', 'Account & cloud')}</h2>
        <AuthPanel
          user={user}
          onUserChange={setUser}
          onMessage={setMsg}
          onSuccess={() => {
            const step = resolveFunnel();
            navigate(step === 'ready' ? nextAfterAuth : funnelPath(step, nextAfterAuth), { replace: true });
          }}
        />
        {msg && <p className="chip primary mt">{msg}</p>}
        {user && !getProfile() && (
          <Link className="btn btn-gold btn-lg mt" to="/start">
            {t('המשך לבחירת מבחן ←', 'Continue to exam selection →')}
          </Link>
        )}
        {user && getProfile() && plan === 'free' && paywallEnabled() && (
          <Link className="btn btn-gold btn-lg mt" to="/upgrade?next=/app">
            {t('המשך לבחירת מסלול ←', 'Continue to plan selection →')}
          </Link>
        )}
      </section>

      <section className="card settings-section">
        <h2 className="display" style={{ marginTop: 0 }}>{t('מבחנים בהכנה', 'Exams you are preparing for')}</h2>
        <p className="muted small">
          {t(
            'אפשר להתכונן לכמה סוגי מבחנים במקביל. החליפו מבחן פעיל בלי לאבד יעדים.',
            'Prepare for several exam types at once. Switch the active exam without losing goals.',
          )}
        </p>
        <div className="stack">
          {tracks.map((tr) => {
            const def = EXAM_BY_ID[tr.examId];
            const active = getProfile()?.examId === tr.examId;
            return (
              <div key={tr.examId} className={`row spread${active ? ' card' : ''}`} style={{ alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <strong>
                    {def.icon} {def.nameShort}
                  </strong>
                  {active && <span className="chip primary" style={{ marginInlineStart: '0.5rem' }}>{t('פעיל', 'Active')}</span>}
                  <div className="small muted">
                    {tr.testDate
                      ? t(`תאריך: ${new Date(tr.testDate).toLocaleDateString(locale)}`, `Date: ${new Date(tr.testDate).toLocaleDateString(locale)}`)
                      : t('תאריך לא הוגדר', 'No date set')}
                    {tr.target != null ? ` · ${t('יעד', 'Target')} ${tr.target}` : ''}
                  </div>
                </div>
                <div className="row">
                  {!active && (
                    <button type="button" className="btn btn-sm" onClick={() => { activateExamTrack(tr.examId); refresh(); setMsg(t('הוחלף מבחן פעיל ✓', 'Active exam switched ✓')); }}>
                      {t('הפוך לפעיל', 'Make active')}
                    </button>
                  )}
                  {!active && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => { removeExamTrack(tr.examId); refresh(); }}>
                      {t('הסר', 'Remove')}
                    </button>
                  )}
                  {active && <Link className="btn btn-ghost btn-sm" to="/start">{t('עריכה', 'Edit')}</Link>}
                </div>
              </div>
            );
          })}
          {tracks.length === 0 && (
            <p className="muted">{t('עדיין אין מסלול — בחרו מבחן בהתחלה.', 'No tracks yet — pick an exam on Start.')}</p>
          )}
        </div>
        {availableExamsToAdd().length > 0 && (
          <div className="mt">
            <h3>{t('הוספת הכנה למבחן נוסף', 'Add prep for another exam')}</h3>
            <div className="exam-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
              {availableExamsToAdd().map((id) => {
                const e = EXAMS.find((x) => x.id === id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    className="exam-card lift"
                    onClick={() => {
                      addExamTrack(id);
                      refresh();
                      setMsg(t(`נוסף: ${e.nameShort}`, `Added: ${e.nameShort}`));
                    }}
                  >
                    <span className="exam-icon">{e.icon}</span>
                    <span className="exam-name">{e.nameShort}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="card settings-section">
        <h2 className="display" style={{ marginTop: 0 }}>{t('ניתוח אישי', 'Personal analytics')}</h2>
        <div className="grid grid-4">
          <div className="stat">
            <span className="value">{totals.total}</span>
            <span className="label">{t('תשובות', 'Answers')}</span>
          </div>
          <div className="stat">
            <span className="value">{Math.round(totals.accuracy * 100)}%</span>
            <span className="label">{t('דיוק', 'Accuracy')}</span>
          </div>
          <div className="stat">
            <span className="value">{sims.length}</span>
            <span className="label">{t('סימולציות', 'Simulations')}</span>
          </div>
          <div className="stat">
            <span className="value">{estimatedLevel(totals.accuracy)}/9</span>
            <span className="label">{t('דרגה משוערת', 'Est. level')}</span>
          </div>
        </div>
        <h3 className="mt">{t('דיוק לפי רמת קושי', 'Accuracy by difficulty')}</h3>
        <div className="row" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
          {([1, 2, 3] as const).map((d) => {
            const bag = byDifficulty[d];
            const pct = bag.t ? Math.round((bag.c / bag.t) * 100) : null;
            return (
              <span key={d} className={`chip difficulty d${d}`}>
                {d}/3 · {pct == null ? '—' : `${pct}%`} ({bag.t})
              </span>
            );
          })}
        </div>
        {sims[0] && (
          <p className="muted small mt">
            {t('סימולציה אחרונה', 'Last simulation')}: {sims[0].title} · {attemptScore(sims[0])}% ·{' '}
            {new Date(sims[0].finishedAt).toLocaleDateString(locale)}
          </p>
        )}
        <div className="row mt">
          <Link className="btn" to="/analytics">{t('ניתוח מלא', 'Full analytics')}</Link>
          <Link className="btn btn-ghost" to="/simulations">{t('סימולציה מתוזמנת', 'Timed simulation')}</Link>
        </div>
      </section>
    </div>
  );
}
