import { adsAllowed } from '../services/entitlements';
import { useT } from '../i18n';

/**
 * Non-intrusive ad placeholder for free users only.
 * Never mount inside a timed quiz. Real AdSense can plug into VITE_ADSENSE_CLIENT later.
 */
export default function AdSlot({ placement = 'home' }: { placement?: 'home' | 'banner' }) {
  const { t } = useT();
  if (!adsAllowed()) return null;

  const client = import.meta.env.VITE_ADSENSE_CLIENT;
  return (
    <aside
      className={`ad-slot ad-slot-${placement}`}
      aria-label={t('פרסומת', 'Advertisement')}
    >
      <span className="ad-label">{t('פרסומת', 'Ad')}</span>
      {client ? (
        <div className="ad-body muted small">{t('מקום למודעה', 'Ad slot')} · {client}</div>
      ) : (
        <div className="ad-body muted small">
          {t(
            'במסלול החינמי מוצגות פרסומות. שדרגו ל-Plus או Pro להסרה.',
            'Free plan shows ads. Upgrade to Plus or Pro to remove them.',
          )}
        </div>
      )}
    </aside>
  );
}
