import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { getCachedCloudUser, pushProgress, refreshCloudSession, type CloudUser } from '../services/cloud';
import { currentExam, getProfile } from '../services/profile';
import { getAttempts } from '../services/storage';
import { currentPlan } from '../services/entitlements';
import { useT } from '../i18n';

/** User hub: cloud account summary, multi-exam prep tracks, and per-user analytics snapshot. */
export default function AccountPage() {
  const { t, locale } = useT();
  const [user, setUser] = useState<CloudUser | null>(getCachedCloudUser());
  const [tracks, setTracks] = useState<ExamTrack[]>(() => listExamTracks());
  const [msg, setMsg] = useState('');
  const attempts = useMemo(() => getAttempts(), []);
  const exam = currentExam();
  const plan = currentPlan(exam.id);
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

  return (
    <div className="stack" style={{ maxWidth: 860 }}>
      <div className="page-head">
        <h1>{t('חשבון וניהול הכנה', 'Account & prep management')}</h1>
        <p>
          {t(
            'בחרו מבחנים נוספים, עקבו אחרי ההתקדמות האישית, וסנכרנו לענן.',
            'Add more exams, track personal progress, and sync to the cloud.',
          )}
        </p>
      </div>

      <div className="card">
        <h2>{t('משתמש', 'User')}</h2>
        {user ? (
          <>
            <p className="muted">
              {t('מחוברים כ־', 'Signed in as ')}
              <strong>{user.displayName || user.email}</strong> ({user.email})
            </p>
            <p className="chip good">{t('מסלול', 'Plan')}: {plan}</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                void pushProgress().then((ok) =>
                  setMsg(ok ? t('סונכרן לענן ✓', 'Synced ✓') : t('הסנכרון נכשל', 'Sync failed')),
                );
              }}
            >
              {t('סנכרון התקדמות לענן', 'Sync progress to cloud')}
            </button>
          </>
        ) : (
          <p className="muted">
            {t('לא מחוברים.', 'Not signed in.')}{' '}
            <Link to="/settings">{t('התחברות / הרשמה בהגדרות', 'Sign in / register in Settings')}</Link>
          </p>
        )}
        {msg && <p className="chip mt">{msg}</p>}
      </div>

      <div className="card">
        <h2>{t('מבחנים בהכנה', 'Exams you are preparing for')}</h2>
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
      </div>

      <div className="card">
        <h2>{t('ניתוח אישי', 'Personal analytics')}</h2>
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
      </div>
    </div>
  );
}
