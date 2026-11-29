import { Link, useLocation } from 'react-router-dom';
import { currentPlan, paywallEnabled } from '../services/entitlements';
import { useT } from '../i18n';

/** Persistent conversion rail — visible for free users outside the upgrade page. */
export default function StickyUpgradeBar() {
  const { t } = useT();
  const loc = useLocation();
  if (!paywallEnabled()) return null;
  if (currentPlan() !== 'free') return null;
  if (
    loc.pathname.startsWith('/upgrade')
    || loc.pathname.startsWith('/start')
    || loc.pathname === '/'
    || loc.pathname.startsWith('/account')
  ) return null;

  return (
    <aside className="sticky-upgrade" role="complementary" aria-label={t('שדרוג', 'Upgrade')}>
      <div className="sticky-upgrade-inner">
        <div className="sticky-upgrade-copy">
          <span className="sticky-upgrade-seal" aria-hidden>✦</span>
          <p>
            <strong>{t('הסטנדרט הזהב פתוח לכם', 'The gold standard is waiting')}</strong>
            <span className="muted small">
              {' '}
              {t('— סימולציות בלי הגבלה, בלי פרסומות, תוכנית שמזהה חולשות.', '— unlimited sims, no ads, a plan that finds weak spots.')}
            </span>
          </p>
        </div>
        <Link className="btn btn-gold btn-sm sticky-upgrade-cta" to="/upgrade">
          {t('לרכישת מנוי ✦', 'Get membership ✦')}
        </Link>
      </div>
    </aside>
  );
}
