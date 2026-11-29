import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

/** Hebrew terms of use — public legal page. */
export default function TermsPage() {
  return (
    <article className="stack legal-page card">
      <PageMeta
        title="תנאי שימוש"
        description="תנאי השימוש של PsychoTech Prep — רישיון, מנויים, אחריות ותוכן לימודי."
        path="/terms"
      />
      <p className="eyebrow">משפטי</p>
      <h1 className="display">תנאי שימוש</h1>
      <p className="muted small">עודכן לאחרונה: נובמבר 2026</p>

      <h2>קבלת התנאים</h2>
      <p>השימוש באתר PsychoTech Prep מהווה הסכמה לתנאים אלה ולמדיניות הפרטיות.</p>

      <h2>השירות</h2>
      <p>
        האתר מספק תרגול וסימולציות להכנה למבחנים. התוכן מיועד לתרגול בלבד ואינו מבטיח קבלה או ציון ספציפי.
        כל השאלות מקוריות ונוצרו לצורכי לימוד.
      </p>

      <h2>חשבון ומנוי</h2>
      <ul className="tips">
        <li>אתם אחראים לשמירת פרטי ההתחברות.</li>
        <li>מסלולים בתשלום (Plus / Pro / ארגון) בהתאם לעמוד המסלולים ולספק התשלום.</li>
        <li>שימוש לרעה, שיתוף חשבון מסחרי או ניסיון פריצה עלולים להוביל להשעיה.</li>
      </ul>

      <h2>קניין רוחני</h2>
      <p>התוכן, העיצוב והקוד שייכים ל־PsychoTech Prep. אין להעתיק או להפיץ ללא אישור.</p>

      <h2>הגבלת אחריות</h2>
      <p>
        השירות ניתן &quot;כפי שהוא&quot;. לא נהיה אחראים לנזק עקיף, אובדן נתונים מקומיים בדפדפן, או תוצאות מבחן רשמי.
      </p>

      <h2>שינויים</h2>
      <p>נוכל לעדכן תנאים אלה. המשך שימוש אחרי עדכון מהווה הסכמה לנוסח המעודכן.</p>

      <p>
        שאלות: <a href="mailto:hello@psychotechprep.com">hello@psychotechprep.com</a>
      </p>

      <Link className="btn btn-gold mt" to="/">חזרה לדף הבית</Link>
    </article>
  );
}
