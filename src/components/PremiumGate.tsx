import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { FeatureKey } from '../models/plan';
import { canAffordEnergy } from '../services/energy';
import { checkAccess } from '../services/entitlements';
import { currentExam } from '../services/profile';
import { useT } from '../i18n';

/** Wraps a whole page or section that is part of a paid plan. Renders children when allowed. */
export default function PremiumGate({ feature, title, children }: { feature: FeatureKey; title: string; children: ReactNode }) {
  const { t } = useT();
  const access = checkAccess(feature, 0);
  const energyOk = canAffordEnergy(feature);
  if (access.allowed && energyOk) return <>{children}</>;
  const exam = currentExam();
  const reason = !access.allowed ? access.reason : 'no_energy';
  return (
    <div className="card empty" style={{ maxWidth: 560, marginInline: 'auto' }}>
      <h2>{title}</h2>
      <p className="muted">
        {reason === 'no_energy'
          ? t('נגמרה האנרגיה להיום. היא מתחדשת מחר — או שדרגו לגישה מלאה בלי פרסומות.', 'Out of energy for today. It refills tomorrow — or upgrade for full access without ads.')
          : t(`החלק הזה כלול ב-Plus / Pro ל${exam.nameShort}. תרגול בסיסי נשאר במסלול החינמי.`, `This is part of Plus / Pro for ${exam.nameShort}. Basic practice stays on the free plan.`)}
      </p>
      <Link className="btn" to={`/upgrade?feature=${feature}&reason=${reason}`}>{t('לפרטים ושדרוג', 'Details and upgrade')}</Link>
    </div>
  );
}
