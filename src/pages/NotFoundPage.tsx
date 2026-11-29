import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

/** Branded 404 — one clear CTA back home. */
export default function NotFoundPage() {
  return (
    <div className="card empty not-found-page">
      <PageMeta
        title="הדף לא נמצא"
        description="העמוד שחיפשתם לא קיים ב־PsychoTech Prep."
        path="/404"
        noIndex
      />
      <p className="hero-eyebrow">404</p>
      <h1 className="display">הדף לא נמצא</h1>
      <p className="muted">ייתכן שהקישור ישן או שהכתובת הוקלדה לא נכון.</p>
      <Link className="btn btn-gold btn-lg" to="/">לדף הבית ✦</Link>
    </div>
  );
}
