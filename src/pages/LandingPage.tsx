import { Link } from 'react-router-dom';
import { HeroMotif } from '../components/VisualMotif';
import { getCachedCloudUser } from '../services/cloud';
import { funnelPath, resolveFunnel } from '../services/funnel';
import { getProfile } from '../services/profile';

/** Public marketing home at `/` — explanations, login, then continue into the app. */
export default function LandingPage() {
  const signedIn = Boolean(getCachedCloudUser());
  const hasExam = Boolean(getProfile());
  const continueTo = signedIn ? funnelPath(resolveFunnel(), '/app') : '/account?next=/start';

  return (
    <div className="onboard landing-page">
      <section className="landing-hero page-enter" aria-label="PsychoTech Prep">
        <div className="landing-hero-media" aria-hidden>
          <img src={`${import.meta.env.BASE_URL}imagery/hero-exam-desk.jpg`} alt="" />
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
            <Link className="btn btn-lg btn-gold" to={continueTo}>
              {signedIn
                ? hasExam
                  ? 'המשך לתוכנית ✦'
                  : 'בחירת מבחן ✦'
                : 'התחברות והתחלה ✦'}
            </Link>
            {!signedIn && (
              <Link className="btn btn-lg btn-ghost-light" to="/account?next=/start">
                יש לי חשבון
              </Link>
            )}
            <Link className="btn btn-lg btn-ghost-light" to="/upgrade">
              לראות מסלולים
            </Link>
          </div>
          <ul className="proof-strip">
            <li>6 סוגי מבחנים</li>
            <li>100+ שאלות לכל רמת קושי</li>
            <li>סימולציות עם טיימר</li>
            <li>בלי כרטיס אשראי להתחלה</li>
          </ul>
        </div>
      </section>

      <section className="landing-promise stagger">
        <article className="promise-tile">
          <HeroMotif variant="seal" />
          <h2 className="display">לא עוד הכנה מקרית</h2>
          <p className="muted">
            כל פרק, כל סימולציה, כל המלצה — מכוונים למבחן שבחרתם. זה ההבדל בין ״תרגלתי״ לבין ״מוכן.״
          </p>
        </article>
        <article className="promise-tile">
          <h2 className="display">לחץ זמן כמו במכון</h2>
          <p className="muted">טיימר לכל פרק, סימון לחזרה, בלי משוב עד הסוף — בדיוק כמו ביום האמת.</p>
        </article>
        <article className="promise-tile">
          <h2 className="display">השקעה שמשתלמת</h2>
          <p className="muted">
            סבב מיון נוסף עולה יקר יותר מכל מנוי שנתי. כאן משדרגים כשמרגישים את המומנטום.
          </p>
          <Link className="btn btn-gold mt" to="/upgrade">
            למסלולי Plus / Pro ←
          </Link>
        </article>
      </section>

      <section className="card rise landing-how">
        <h2 className="display" style={{ marginTop: 0 }}>
          איך זה עובד?
        </h2>
        <ol className="tips">
          <li>
            <strong>יוצרים חשבון</strong> — ההתקדמות נשמרת בענן בין מכשירים.
          </li>
          <li>
            <strong>בוחרים מבחן</strong> — פסיכוטכני, פסיכומטרי, צו ראשון, משטרה, SAT או GMAT.
          </li>
          <li>
            <strong>בוחרים מסלול</strong> — חינם להתחלה, או Plus / Pro לגישה מלאה בלי פרסומות.
          </li>
          <li>
            <strong>מתרגלים</strong> — סימולציות מתוזמנות, תרגול ממוקד, ומעקב אחרי חולשות.
          </li>
        </ol>
        <Link className="btn btn-gold btn-lg mt" to={continueTo}>
          {signedIn ? 'המשך ←' : 'מתחילים עכשיו ✦'}
        </Link>
      </section>
    </div>
  );
}
