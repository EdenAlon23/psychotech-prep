import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

/** Hebrew privacy policy — public legal page. */
export default function PrivacyPage() {
  return (
    <article className="stack legal-page card">
      <PageMeta
        title="מדיניות פרטיות"
        description="מדיניות הפרטיות של PsychoTech Prep — איסוף מידע, עוגיות, אבטחה וזכויות משתמשים."
        path="/privacy"
      />
      <p className="eyebrow">משפטי</p>
      <h1 className="display">מדיניות פרטיות</h1>
      <p className="muted small">עודכן לאחרונה: נובמבר 2026</p>

      <h2>מי אנחנו</h2>
      <p>
        PsychoTech Prep (&quot;אנחנו&quot;) מספקת פלטפורמת הכנה למבחנים. יצירת קשר:{' '}
        <a href="mailto:hello@psychotechprep.com">hello@psychotechprep.com</a>.
      </p>

      <h2>איזה מידע נאסף</h2>
      <ul className="tips">
        <li>פרטי חשבון: אימייל, שם תצוגה, סיסמה מוצפנת.</li>
        <li>נתוני תרגול: תשובות, ציונים, העדפות מבחן — לסנכרון והתאמה אישית.</li>
        <li>נתוני תשלום מטופלים אצל ספק התשלומים (Lemon Squeezy); אנחנו לא שומרים מספרי כרטיס.</li>
        <li>נתוני שימוש טכניים (כתובת IP, סוג דפדפן) לצורכי אבטחה ואמינות.</li>
      </ul>

      <h2>עוגיות ומדידה</h2>
      <p>
        עוגיית התחברות הכרחית להפעלת החשבון. מדידת אנליטיקס (אם מופעלת) רצה רק אחרי הסכמה בבאנר העוגיות.
        ניתן לשנות העדפה בכל עת דרך באנר העוגיות או מחיקת נתוני האתר בדפדפן.
      </p>

      <h2>שימוש במידע</h2>
      <p>להפעלת השירות, סנכרון התקדמות, אבטחה, תמיכה, ושיפור המוצר. לא מוכרים מידע אישי לצד ג׳.</p>

      <h2>אבטחה ושמירה</h2>
      <p>
        סיסמאות נשמרות כהאש. תעבורת האתר ב־HTTPS. שומרים מידע כל עוד החשבון פעיל או כנדרש בחוק.
      </p>

      <h2>זכויותיכם</h2>
      <p>
        ניתן לבקש עיון, תיקון או מחיקה של מידע בחשבון בפנייה למייל למעלה. בלי חשבון — המידע נשמר מקומית בדפדפן בלבד.
      </p>

      <Link className="btn btn-gold mt" to="/">חזרה לדף הבית</Link>
    </article>
  );
}
