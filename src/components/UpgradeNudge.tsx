import { Link } from 'react-router-dom';
import { adsAllowed, currentPlan, paywallEnabled } from '../services/entitlements';
import { energySnapshot, getEnergyBalance, isFullSimTrialUsed } from '../services/energy';
import { useT } from '../i18n';

/** Soft post-value upgrade prompt — never blocks the current session. */
export default function UpgradeNudge() {
  const { t } = useT();
  if (!paywallEnabled() || currentPlan() !== 'free') return null;

  const energy = energySnapshot();
  const lowEnergy = !energy.unlimited && getEnergyBalance() <= 2;
  const afterTrial = isFullSimTrialUsed();
  if (!lowEnergy && !afterTrial && !adsAllowed()) return null;
  if (!lowEnergy && !afterTrial) return null;

  const copy = lowEnergy
    ? t(
        'נגמרה כמעט האנרגיה להיום — היא מתחדשת מחר, או שדרגו לגישה בלי הגבלה ובלי פרסומות.',
        'Almost out of energy for today — it refills tomorrow, or upgrade for unlimited access without ads.',
      )
    : t(
        'סיימתם סימולציה מלאה — יש מומנטום. Plus או Pro פותחים סימולציות בלי הגבלה ומסירים פרסומות.',
        'You finished a full practice test — nice momentum. Plus or Pro unlock unlimited sims and remove ads.',
      );

  return (
    <section className="card upgrade-nudge upgrade-nudge-luxe rise">
      <div className="upgrade-nudge-media" aria-hidden>
        <img src={`${import.meta.env.BASE_URL}imagery/gold-standard-seal.min.jpg`} alt="חותם הסטנדרט הזהב" />
      </div>
      <div className="row spread upgrade-nudge-body">
        <div>
          <p className="hero-eyebrow" style={{ marginBottom: '0.35rem' }}>✦ {t('מומנטום', 'Momentum')}</p>
          <h2 className="display" style={{ margin: 0, fontSize: '1.25rem' }}>
            {t('אתם במומנטום — אל תעצרו באמצע', "You're on a roll — don't stop mid-prep")}
          </h2>
          <p className="muted small" style={{ marginBottom: 0 }}>{copy}</p>
        </div>
        <Link className="btn btn-gold" to="/upgrade">{t('לשדרג עכשיו ✦', 'Upgrade now ✦')}</Link>
      </div>
    </section>
  );
}
