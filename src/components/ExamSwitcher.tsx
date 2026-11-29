import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EXAM_BY_ID, EXAMS } from '../data/exams';
import type { ExamId } from '../data/exams';
import {
  activateExamTrack,
  addExamTrack,
  listExamTracks,
  peekExamTracks,
  type ExamTrack,
} from '../services/examTracks';
import { currentExam } from '../services/profile';
import { useT } from '../i18n';

function daysLeft(iso: string): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso) - Date.now();
  if (!Number.isFinite(ms)) return null;
  return Math.ceil(ms / 86_400_000);
}

/** Header control: pick / switch / add exam tracks without leaving the page. */
export default function ExamSwitcher() {
  const { t, locale } = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [exam, setExam] = useState(currentExam());
  const [tracks, setTracks] = useState<ExamTrack[]>(() => listExamTracks());
  const [adding, setAdding] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const refresh = () => {
    setExam(currentExam());
    setTracks(listExamTracks());
  };

  useEffect(() => {
    const onProf = () => {
      setExam(currentExam());
      setTracks(listExamTracks());
    };
    // Peek only — avoid sync/write loop when we are the ones who wrote tracks.
    const onTracks = () => {
      setExam(currentExam());
      setTracks(peekExamTracks());
    };
    window.addEventListener('pp:profile', onProf);
    window.addEventListener('pp:tracks', onTracks);
    return () => {
      window.removeEventListener('pp:profile', onProf);
      window.removeEventListener('pp:tracks', onTracks);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) {
        setOpen(false);
        setAdding(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setAdding(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const switchTo = (id: ExamId) => {
    activateExamTrack(id);
    refresh();
    setOpen(false);
    setAdding(false);
    navigate('/app');
  };

  const add = (id: ExamId) => {
    addExamTrack(id);
    activateExamTrack(id);
    refresh();
    setAdding(false);
    setOpen(false);
    navigate(`/start?exam=${id}`);
  };

  const available = useMemo(() => {
    const have = new Set(tracks.map((tr) => tr.examId));
    return EXAMS.map((e) => e.id).filter((id) => !have.has(id));
  }, [tracks]);

  return (
    <div className={`exam-switcher${open ? ' is-open' : ''}`} ref={root}>
      <button
        type="button"
        className="exam-chip exam-switcher-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="exam-switcher-icon">{exam.icon}</span>
        <span className="exam-switcher-label">{exam.nameShort}</span>
        <span className="exam-switcher-caret" aria-hidden>▾</span>
      </button>

      {open && (
        <div className="exam-switcher-panel rise" role="dialog" aria-label={t('בחירת מבחן', 'Choose exam')}>
          <div className="exam-switcher-head">
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>{t('מסלולי ההכנה שלי', 'My prep tracks')}</p>
              <h3 className="display" style={{ margin: 0, fontSize: '1.15rem' }}>
                {t('החלפה בלחיצה', 'Switch in one tap')}
              </h3>
            </div>
            <Link className="btn btn-sm btn-ghost" to="/account" onClick={() => setOpen(false)}>
              {t('ניהול', 'Manage')}
            </Link>
          </div>

          <ul className="exam-switcher-list">
            {tracks.map((tr) => {
              const meta = EXAM_BY_ID[tr.examId];
              const active = tr.examId === exam.id;
              const left = daysLeft(tr.testDate);
              return (
                <li key={tr.examId}>
                  <button
                    type="button"
                    className={`exam-switcher-item${active ? ' is-active' : ''}`}
                    onClick={() => switchTo(tr.examId)}
                  >
                    <span className="exam-switcher-item-icon">{meta.icon}</span>
                    <span className="exam-switcher-item-body">
                      <strong>{meta.nameShort}</strong>
                      <span className="small muted">
                        {tr.testDate
                          ? `${new Date(tr.testDate).toLocaleDateString(locale)}${left != null ? ` · ${left} ${t('ימים', 'days')}` : ''}`
                          : t('בלי תאריך מבחן', 'No exam date')}
                        {tr.target != null ? ` · ${t('יעד', 'target')} ${tr.target}` : ''}
                      </span>
                    </span>
                    {active && <span className="chip good small-chip">{t('פעיל', 'Active')}</span>}
                  </button>
                </li>
              );
            })}
            {tracks.length === 0 && (
              <li className="muted small" style={{ padding: '0.75rem' }}>
                {t('עדיין אין מסלולים — בחרו מבחן להתחלה.', 'No tracks yet — pick an exam to start.')}
              </li>
            )}
          </ul>

          {adding ? (
            <div className="exam-switcher-add">
              <p className="small muted" style={{ margin: '0 0 0.5rem' }}>{t('הוספת מבחן חדש', 'Add another exam')}</p>
              <div className="exam-switcher-add-grid">
                {available.map((id) => {
                  const meta = EXAM_BY_ID[id];
                  return (
                    <button key={id} type="button" className="exam-switcher-add-card" onClick={() => add(id)}>
                      <span>{meta.icon}</span>
                      <b>{meta.nameShort}</b>
                    </button>
                  );
                })}
                {available.length === 0 && (
                  <p className="small muted">{t('כל המבחנים כבר במסלולים שלכם.', 'All exams are already in your tracks.')}</p>
                )}
              </div>
              <button type="button" className="btn btn-sm btn-ghost mt" onClick={() => setAdding(false)}>
                {t('ביטול', 'Cancel')}
              </button>
            </div>
          ) : (
            <div className="exam-switcher-actions">
              <button type="button" className="btn btn-sm btn-gold" onClick={() => setAdding(true)} disabled={available.length === 0}>
                {t('+ מבחן נוסף', '+ Another exam')}
              </button>
              <Link className="btn btn-sm btn-ghost" to="/start" onClick={() => setOpen(false)}>
                {t('הגדרה מלאה', 'Full setup')}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
