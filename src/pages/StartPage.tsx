import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { HeroMotif } from '../components/VisualMotif';
import { EXAMS, isExamId, type ExamId } from '../data/exams';
import { getCachedCloudUser } from '../services/cloud';
import { activateExamTrack, addExamTrack, updateExamTrack } from '../services/examTracks';
import { paywallEnabled } from '../services/entitlements';
import { examById, getProfile } from '../services/profile';

const PROVIDERS = ['לא ידוע', 'אדם מילוא', 'מכון הדס', 'ענבל', 'המכון לניהול', 'נובה', 'מכון מלם', 'גיוון', 'אחר'];
const LEVELS: { v: 1 | 2 | 3; t: string; d: string; tEn: string; dEn: string }[] = [
  { v: 1, t: 'מתחיל/ה', d: 'עוד לא תרגלתי בכלל', tEn: 'Beginner', dEn: "I haven't practiced yet" },
  { v: 2, t: 'בינוני', d: 'תרגלתי קצת / מכיר את סוגי השאלות', tEn: 'Intermediate', dEn: 'I know the question types' },
  { v: 3, t: 'מתקדם/ת', d: 'רוצה ללטש ולשפר ציון', tEn: 'Advanced', dEn: 'I want to polish my score' },
];

/** Brand-first landing → 3-step onboarding. */
export default function StartPage() {
  const nav = useNavigate();
  const prev = getProfile();
  const [params] = useSearchParams();
  const fromLink = params.get('exam');
  const [step, setStep] = useState(isExamId(fromLink) ? 1 : 0);
  const [examId, setExamId] = useState<ExamId>(isExamId(fromLink) ? fromLink : prev?.examId ?? 'psychotech');
  const [testDate, setTestDate] = useState(prev?.testDate ?? '');
  const [target, setTarget] = useState<string>(prev?.target?.toString() ?? '');
  const [minutes, setMinutes] = useState(prev?.minutesPerDay ?? 30);
  const [level, setLevel] = useState<1 | 2 | 3>(prev?.level ?? 2);
  const [employer, setEmployer] = useState(prev?.employer ?? '');
  const [provider, setProvider] = useState(prev?.provider ?? 'לא ידוע');
  const exam = examById(examId);
  const en = exam.lang === 'en';
  const t = (he: string, eng: string) => (en ? eng : he);

  const finish = () => {
    const tNum = Number(target);
    const resolvedTarget =
      target && Number.isFinite(tNum) ? Math.min(exam.score.max, Math.max(exam.score.min, tNum)) : null;
    addExamTrack(examId, {
      testDate,
      target: resolvedTarget,
      minutesPerDay: minutes,
      level,
      employer: exam.asksEmployer ? employer.trim().slice(0, 80) || undefined : undefined,
      provider: exam.asksEmployer && provider !== 'לא ידוע' ? provider : undefined,
    });
    updateExamTrack(examId, {
      testDate,
      target: resolvedTarget,
      minutesPerDay: minutes,
      level,
      employer: exam.asksEmployer ? employer.trim().slice(0, 80) || undefined : undefined,
      provider: exam.asksEmployer && provider !== 'לא ידוע' ? provider : undefined,
    });
    activateExamTrack(examId);
    nav(paywallEnabled() ? '/upgrade?next=/app' : '/app');
  };


  const signedIn = Boolean(getCachedCloudUser());
  const begin = () => {
    if (!signedIn) {
      nav('/account?next=/start');
      return;
    }
    setStep(0);
  };

  if (step >= 0 && !signedIn) {
    return <Navigate to="/account?next=/start" replace />;
  }

  return (
    <div className="onboard" dir={step > 0 && en ? 'ltr' : undefined} lang={step > 0 && en ? 'en' : undefined}>
      <PageMeta
        title="בחירת מבחן ותוכנית · PsychoTech Prep"
        description="בחרו מבחן, תאריך יעד ורמת תרגול — ונבנה לכם תוכנית יומית."
        path="/start"
      />
      {step === -1 && (
        <section className="landing-hero page-enter" aria-label="PsychoTech Prep">
          <div className="landing-hero-media" aria-hidden>
            <img src={`${import.meta.env.BASE_URL}imagery/hero-exam-desk.jpg`} alt="שולחן הכנה למבחן" />
            <span className="landing-hero-veil" />
          </div>
          <div className="landing-hero-copy rise">
            <p className="hero-eyebrow gold-shimmer">✦ PsychoTech Prep</p>
            <h1 className="brand-mark">
              הסטנדרט <b>הזהב</b>
              <br />
              להכנה למבחן
            </h1>
            <p className="landing-lead">
              סימולציות בתנאי אמת. תרגול שמזהה חולשות. תוכנית יומית שלא משאירה מקום לספק —
              כדי שתגיעו ליום המבחן רגועים, חדים, ובטוחים בעצמכם.
            </p>
            <ol className="funnel-steps proof-strip" aria-label="איך מתחילים">
              <li>1. התחברות</li>
              <li>2. בחירת מבחן</li>
              <li>3. בחירת מסלול</li>
              <li>4. תרגול</li>
            </ol>
            <div className="row mt landing-cta">
              <button type="button" className="btn btn-lg btn-gold" onClick={begin}>
                {signedIn ? 'בחירת מבחן ✦' : 'התחברות והתחלה ✦'}
              </button>
            </div>
            <p className="landing-secondary-links muted small">
              <Link to="/upgrade">מסלולים</Link>
              {' · '}
              <Link to="/account">חשבון</Link>
            </p>
            <ul className="proof-strip">
              <li>6 סוגי מבחנים</li>
              <li>100+ שאלות לכל רמת קושי</li>
              <li>סימולציות עם טיימר</li>
              <li>בלי כרטיס אשראי להתחלה</li>
            </ul>
          </div>
        </section>
      )}

      {step === -1 && (
        <section className="landing-promise stagger">
          <article className="promise-tile">
            <HeroMotif variant="seal" />
            <h2 className="display">לא עוד הכנה מקרית</h2>
            <p className="muted">כל פרק, כל סימולציה, כל המלצה — מכוונים למבחן שבחרתם. זה ההבדל בין ״תרגלתי״ לבין ״מוכן.״</p>
          </article>
          <article className="promise-tile">
            <h2 className="display">לחץ זמן כמו במכון</h2>
            <p className="muted">טיימר לכל פרק, סימון לחזרה, בלי משוב עד הסוף — בדיוק כמו ביום האמת.</p>
          </article>
          <article className="promise-tile">
            <h2 className="display">השקעה שמשתלמת</h2>
            <p className="muted">סבב מיון נוסף עולה יקר יותר מכל מנוי שנתי. כאן משדרגים כשמרגישים את המומנטום.</p>
            <Link className="btn btn-gold mt" to="/upgrade">למסלולי Plus / Pro ←</Link>
          </article>
        </section>
      )}

      {step >= 0 && (
        <div className="steps" aria-hidden>
          {[0, 1, 2].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}
        </div>
      )}

      {step === 0 && (
        <section key="s0" className="page-enter">
          <p className="eyebrow">שלב 1 מתוך 3 · Step 1 of 3</p>
          <h1 className="display">לאיזה מבחן מתכוננים?</h1>
          <p className="muted">המערכת תתאים את הנושאים, הסימולציות, תוכנית הלימוד והערכת הציון למבחן שתבחרו. <span lang="en" dir="ltr">SAT / GMAT get an English interface.</span></p>
          <div className="exam-grid stagger">
            {EXAMS.map((e) => (
              <button key={e.id} className={`exam-card lift ${examId === e.id ? 'selected' : ''}`} onClick={() => { setExamId(e.id); setTarget(''); }} aria-pressed={examId === e.id}>
                <span className="exam-icon">{e.icon}</span>
                <span className="exam-name">{e.nameShort}</span>
                <span className="exam-org">{e.org}</span>
                <span className="exam-aud">{e.audience}</span>
              </button>
            ))}
          </div>
          <div className="row mt">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(-1)}>→ חזרה</button>
            <button type="button" className="btn btn-lg btn-gold" onClick={() => setStep(1)}>{t('בואו נתחיל ←', "Let's begin →")}</button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section key="s1" className="page-enter">
          <p className="eyebrow">{t('שלב 2 מתוך 3', 'Step 2 of 3')} · {exam.icon} {exam.nameShort}</p>
          <h1 className="display">{t('מתי המבחן ומה המטרה?', 'When is the exam, and what is your goal?')}</h1>
          <div className="card form-card stagger">
            <label className="field-label">{t('תאריך המבחן', 'Exam date')} <span className="muted small">{t('(אם ידוע)', '(if known)')}</span>
              <input className="input" type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} />
            </label>
            <label className="field-label">{en ? 'Target score' : 'ציון יעד'} <span className="muted small">({exam.score.label}: {exam.score.min}–{exam.score.max})</span>
              <input className="input" type="number" inputMode="numeric" min={exam.score.min} max={exam.score.max} step={exam.score.step} value={target} onChange={(e) => setTarget(e.target.value)} placeholder={String(Math.round((exam.score.min + exam.score.max) * 0.6 / exam.score.step) * exam.score.step)} />
            </label>
            {exam.asksEmployer && (
              <>
                <label className="field-label">לאיזו חברה / תפקיד המיון?
                  <input className="input" value={employer} onChange={(e) => setEmployer(e.target.value)} placeholder="למשל: בנק, חברת הייטק, שירות המדינה" />
                </label>
                <label className="field-label">איזה מכון מאבחן?
                  <select className="input" value={provider} onChange={(e) => setProvider(e.target.value)}>
                    {PROVIDERS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </label>
              </>
            )}
          </div>
          <details className="card mt exam-info">
            <summary>{t('מה יש במבחן הזה?', "What's on this exam?")}</summary>
            <p className="muted">{exam.summary}</p>
            <ul>{exam.structure.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="small muted">{exam.officialHint}</p>
          </details>
          <div className="row mt">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>{t('→ חזרה', '← Back')}</button>
            <button type="button" className="btn btn-lg btn-gold" onClick={() => setStep(2)}>{t('המשך ←', 'Continue →')}</button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section key="s2" className="page-enter">
          <p className="eyebrow">{t('שלב 3 מתוך 3', 'Step 3 of 3')}</p>
          <h1 className="display">{t('כמה זמן ביום, ומאיפה מתחילים?', 'How much time a day, and where do you start?')}</h1>
          <div className="card form-card">
            <label className="field-label">{t('דקות תרגול ביום:', 'Practice minutes per day:')} <b className="gold">{minutes}</b>
              <input type="range" min={10} max={120} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
            </label>
            <div className="level-grid stagger">
              {LEVELS.map((l) => (
                <button key={l.v} type="button" className={`level-card lift ${level === l.v ? 'selected' : ''}`} onClick={() => setLevel(l.v)} aria-pressed={level === l.v}>
                  <b>{t(l.t, l.tEn)}</b><span className="small muted">{t(l.d, l.dEn)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="row mt">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>{t('→ חזרה', '← Back')}</button>
            <button type="button" className="btn btn-lg btn-gold" onClick={finish}>{t('בניית התוכנית שלי ✦', 'Build my plan ✦')}</button>
          </div>
        </section>
      )}
    </div>
  );
}
