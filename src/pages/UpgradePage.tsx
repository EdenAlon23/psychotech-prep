import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EXAM_BY_ID } from '../data/exams';
import {
  PRICING_SKUS,
  annualSavingsPercent,
  monthlyEquivalent,
  orgContactEmail,
  skuCheckout,
  skuPrice,
  type PricingSku,
} from '../data/pricing';
import type { FeatureKey } from '../models/plan';
import PageMeta from '../components/PageMeta';
import { HeroMotif } from '../components/VisualMotif';
import { getCachedCloudUser } from '../services/cloud';
import { getEnergyBalance, energyUnlimited } from '../services/energy';
import { currentPlan, getLicense, paywallEnabled } from '../services/entitlements';
import { markPlanChosen, sanitizeNext } from '../services/funnel';
import { activateLicense } from '../services/license';
import { currentExam } from '../services/profile';
import { useT } from '../i18n';

type Tab = 'individual' | 'energy' | 'org';

const FEATURE_NAMES: Partial<Record<FeatureKey, [string, string]>> = {
  simulation_all: ['כל הסימולציות', 'all practice tests'],
  simulation_short: ['סימולציה מקוצרת', 'short practice test'],
  practice_questions: ['תרגול לפי נושאים', 'topic practice'],
  focus_practice: ['תרגול ממוקד חולשות', 'weak-spot practice'],
  interview_coach: ['הכנה לראיון', 'interview prep'],
  personality_analysis: ['ניתוח שאלון אישיות', 'personality analysis'],
};

function SkuCard({
  sku,
  title,
  highlighted,
  cta,
  examId,
}: {
  sku: PricingSku;
  title: string;
  highlighted?: boolean;
  cta: string;
  examId?: string;
}) {
  const url = skuCheckout(sku, examId as never);
  const price = skuPrice(sku);
  const perMonth = monthlyEquivalent(sku);
  return (
    <div className={`card pricing-card${highlighted ? ' pricing-card-featured' : ''}`}>
      <div className="row spread">
        <h3 style={{ margin: 0 }}>{title}</h3>
        <span className="chip primary">{price}</span>
      </div>
      {perMonth && <p className="small muted">≈ {perMonth}/mo</p>}
      {url ? (
        <a className={`btn${highlighted ? ' btn-gold' : ''} mt`} href={url} target="_blank" rel="noopener noreferrer">
          {cta}
        </a>
      ) : (
        <p className="chip mt">{cta} · soon</p>
      )}
    </div>
  );
}

export default function UpgradePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, locale } = useT();
  const [key, setKey] = useState('');
  const [orgCode, setOrgCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [interval, setIntervalBilling] = useState<'month' | 'year' | 'lifetime'>('year');
  const tabParam = params.get('tab');
  const [tab, setTab] = useState<Tab>(
    tabParam === 'energy' || tabParam === 'org' ? tabParam : 'individual',
  );
  const reason = params.get('reason');
  const feature = params.get('feature') as FeatureKey | null;
  const continueTo = sanitizeNext(params.get('next'), '/app');
  const exam = currentExam();
  const license = getLicense();
  const plan = currentPlan(exam.id);
  const goAfterPlan = () => {
    markPlanChosen();
    navigate(continueTo);
  };
  const otherExamPass = license?.examId && license.examId !== exam.id ? EXAM_BY_ID[license.examId] : null;
  const energy = energyUnlimited() ? null : getEnergyBalance();

  const plusMonth = PRICING_SKUS.find((s) => s.id === 'plus_month')!;
  const plusYear = PRICING_SKUS.find((s) => s.id === 'plus_year')!;
  const plusLife = PRICING_SKUS.find((s) => s.id === 'plus_lifetime')!;
  const proMonth = PRICING_SKUS.find((s) => s.id === 'pro_month')!;
  const proYear = PRICING_SKUS.find((s) => s.id === 'pro_year')!;
  const proLife = PRICING_SKUS.find((s) => s.id === 'pro_lifetime')!;
  const passOnce = PRICING_SKUS.find((s) => s.id === 'pass_once')!;
  const plusSku = interval === 'lifetime' ? plusLife : interval === 'year' ? plusYear : plusMonth;
  const proSku = interval === 'lifetime' ? proLife : interval === 'year' ? proYear : proMonth;
  const energySkus = useMemo(() => PRICING_SKUS.filter((s) => s.audience === 'energy'), []);
  const orgSkus = useMemo(() => PRICING_SKUS.filter((s) => s.audience === 'org'), []);
  const plusSave = annualSavingsPercent(plusMonth, plusYear);
  const proSave = annualSavingsPercent(proMonth, proYear);

  const reasons: Record<string, string> = {
    daily_limit: t('הגעתם למכסת המסלול החינמי.', "You've reached the free plan limit."),
    locked: t(`החלק הזה כלול ב-Plus / Pro ל${exam.nameShort}.`, `This is part of Plus / Pro for ${exam.nameShort}.`),
    no_energy: t('נגמרה האנרגיה להיום — מתחדשת מחר, או קנו חבילה / שדרגו.', 'Out of energy for today — refills tomorrow, or buy a pack / upgrade.'),
  };

  const activate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const error = await activateLicense(key);
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error });
      return;
    }
    const l = getLicense();
    if (l?.examId && l.examId !== exam.id) {
      setMsg({
        ok: true,
        text: t(
          `הקוד הופעל עבור ${EXAM_BY_ID[l.examId].nameShort}. כדי להשתמש בו, החליפו מבחן.`,
          `Activated for the ${EXAM_BY_ID[l.examId].nameShort}. Switch exam to use it.`,
        ),
      });
      return;
    }
    setMsg({ ok: true, text: t('המנוי / האנרגיה הופעלו ✓', 'Pass / energy activated ✓') });
    setTimeout(() => navigate(-1), 900);
  };

  const redeemOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!getCachedCloudUser()) {
      setMsg({ ok: false, text: t('יש להתחבר בהגדרות לפני הצטרפות לארגון', 'Sign in under Settings before joining an org') });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/org/redeem', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: orgCode }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      setBusy(false);
      if (!res.ok) {
        setMsg({ ok: false, text: data.error ?? t('ההצטרפות נכשלה', 'Could not join') });
        return;
      }
      setMsg({ ok: true, text: t('הצטרפתם לארגון ✓ בלי פרסומות', 'Joined the organization ✓ No ads') });
    } catch {
      setBusy(false);
      setMsg({ ok: false, text: t('אין חיבור לשרת', 'No server connection') });
    }
  };

  const contact = `mailto:${orgContactEmail()}?subject=${encodeURIComponent('PsychoTech Prep — הצעת מחיר לארגון')}`;

  return (
    <div className="stack upgrade-page">
      <PageMeta
        title={t('מסלולים ומחירים', 'Plans & pricing')}
        description={t(
          'Plus, Pro, אנרגיה וארגונים — בחרו מסלול שמתאים להכנה שלכם.',
          'Plus, Pro, energy packs, and orgs — pick a plan that fits your prep.',
        )}
        path="/upgrade"
      />
      <section className="upgrade-hero upgrade-hero-photo rise">
        <div className="upgrade-hero-media" aria-hidden>
          <img src={`${import.meta.env.BASE_URL}imagery/hero-exam-desk.min.jpg`} alt="רקע פרימיום להכנת מבחנים" />
          <span className="landing-hero-veil" />
        </div>
        <div className="upgrade-hero-copy">
          <p className="hero-eyebrow gold-shimmer">✦ {t('הסטנדרט הזהב', 'The gold standard')}</p>
          <h1 className="display">
            {t('השקיעו בהכנה — לא בעוד סבב מבחנים', 'Invest in prep — not another exam retake')}
          </h1>
          <p className="lead">
            {t(
              'סבב מיון חוזר עולה יותר מכל מנוי שנתי. כאן מקבלים סימולציות בלי הגבלה, בלי פרסומות, ותרגול שמזהה חולשות — עד שאתם מוכנים.',
              'Another screening round costs more than any yearly plan. Here you get unlimited sims, no ads, and practice that finds weak spots — until you are ready.',
            )}
          </p>
          <ul className="proof-strip">
            <li>{t('חודשי · שנתי · זמני · קבוע', 'Monthly · yearly · temporary · lifetime')}</li>
            <li>{t('חיסכון שנתי משמעותי', 'Meaningful yearly savings')}</li>
            <li>{t(`מותאם ל${exam.nameShort}`, `Tuned for ${exam.nameShort}`)}</li>
          </ul>
          <a className="btn btn-gold btn-lg mt" href="#plans">
            {t('לבחירת מסלול ✦', 'Choose a plan ✦')}
          </a>
        </div>
        <div className="upgrade-hero-seal float-breathe">
          <HeroMotif variant="seal" />
        </div>
      </section>

      <blockquote className="quote-rail rise">
        <p>
          {t(
            '״סוף סוף הכנה שמרגישה כמו המבחן האמיתי — לא עוד שאלונים אקראיים מהרשת.״',
            '"Finally prep that feels like the real exam — not another random quiz online."',
          )}
        </p>
        <cite>{t('סטנדרט הזהב · PsychoTech Prep', 'The gold standard · PsychoTech Prep')}</cite>
      </blockquote>

      <div className="value-rail stagger">
        <div className="tile"><strong>6</strong><span>{t('סוגי מבחנים', 'exam types')}</span></div>
        <div className="tile"><strong>∞</strong><span>{t('שאלות מחוללות', 'generated questions')}</span></div>
        <div className="tile"><strong>1</strong><span>{t('תוכנית אישית', 'personal plan')}</span></div>
      </div>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[0, 1].flatMap((copy) =>
            [
              t('סימולציה מלאה', 'Full simulation'),
              t('תרגול אדפטיבי', 'Adaptive drills'),
              t('מחברת טעויות', 'Mistakes notebook'),
              t('הערכת ציון', 'Score estimate'),
              t('הכנה לראיון', 'Interview prep'),
              t('בלי פרסומות ב-Plus', 'Ad-free on Plus'),
            ].map((label, i) => <span key={`${copy}-${i}`}>{label}</span>),
          )}
        </div>
      </div>

      <div className="page-head" style={{ marginBottom: 0 }}>
        {!paywallEnabled() && (
          <p className="chip good">{t('כרגע הכל פתוח בחינם באתר — המחירים מוצגים לתצוגה.', 'Everything is free right now — prices are shown for preview.')}</p>
        )}
        {reason && (
          <p className="chip warn">
            {reasons[reason] ?? ''}
            {feature && FEATURE_NAMES[feature] ? ` (${t(...FEATURE_NAMES[feature]!)})` : ''}
          </p>
        )}
        {energy !== null && (
          <p className="chip">{t('אנרגיה נותרת היום', 'Energy left today')}: {energy}</p>
        )}
        {plan !== 'free' && license && (
          <p className="chip good">
            {t('מסלול פעיל', 'Active plan')}: {plan}
            {license.validUntil ? ` · ${new Date(license.validUntil).toLocaleDateString(locale)}` : ''}
          </p>
        )}
      </div>

      <div className="tabs pricing-tabs" role="tablist">
        {(
          [
            ['individual', t('פרטי', 'Individual')],
            ['energy', t('אנרגיה', 'Energy')],
            ['org', t('ארגונים', 'Organizations')],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className={tab === id ? 'active' : ''}
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'individual' && (
        <section className="stack" id="plans">
          <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className={`chip${interval === 'month' ? ' selected' : ''}`} onClick={() => setIntervalBilling('month')}>
              {t('חודשי', 'Monthly')}
            </button>
            <button type="button" className={`chip${interval === 'year' ? ' selected' : ''}`} onClick={() => setIntervalBilling('year')}>
              {t('שנתי (חסכון)', 'Yearly (save)')}
            </button>
            <button type="button" className={`chip${interval === 'lifetime' ? ' selected' : ''}`} onClick={() => setIntervalBilling('lifetime')}>
              {t('קבוע / לכל החיים', 'Permanent / lifetime')}
            </button>
          </div>

          <div className="grid grid-3">
            <div className="card pricing-card">
              <h3 style={{ margin: 0 }}>{t('חינם', 'Free')}</h3>
              <p className="chip">₪0</p>
              <ul className="tips">
                <li>{t('אנרגיה יומית + פרסומות', 'Daily energy + ads')}</li>
                <li>{t('סימולציה מקוצרת ותרגול', 'Short sims and practice')}</li>
                <li>{t('סימולציה מלאה אחת לניסיון', 'One full-sim trial')}</li>
              </ul>
              <button type="button" className="btn mt" onClick={goAfterPlan}>
                {t('המשך במסלול חינם ←', 'Continue on Free →')}
              </button>
            </div>

            <div className="card pricing-card pricing-card-featured">
              <span className="pricing-badge">{t('הכי פופולרי', 'Most popular')}</span>
              <div className="row spread">
                <h3 style={{ margin: 0 }}>Plus · {exam.icon} {exam.nameShort}</h3>
                {interval === 'year' && plusSave != null && (
                  <span className="chip good">-{plusSave}%</span>
                )}
              </div>
              <p className="price-xl">{skuPrice(plusSku)}</p>
              <ul className="tips">
                <li>{t('בלי פרסומות, בלי מגבלת אנרגיה', 'No ads, unlimited energy')}</li>
                <li>{t(`גישה מלאה למבחן ${exam.nameShort}`, `Full access for ${exam.nameShort}`)}</li>
                <li>{t('כל הסימולציות והתרגול הממוקד', 'All sims and focused practice')}</li>
                {interval === 'lifetime' && <li>{t('תשלום חד-פעמי — גישה קבועה', 'One payment — permanent access')}</li>}
              </ul>
              {(() => {
                const url = skuCheckout(plusSku, exam.id);
                return url ? (
                  <a className="btn btn-gold mt" href={url} target="_blank" rel="noopener noreferrer">
                    {t('לרכישת Plus ←', 'Get Plus →')}
                  </a>
                ) : (
                  <p className="chip mt">{t('הרכישה תיפתח בקרוב', 'Purchasing opens soon')}</p>
                );
              })()}
            </div>

            <div className="card pricing-card">
              <div className="row spread">
                <h3 style={{ margin: 0 }}>Pro</h3>
                {interval === 'year' && proSave != null && (
                  <span className="chip good">-{proSave}%</span>
                )}
              </div>
              <p className="price-xl">{skuPrice(proSku)}</p>
              <ul className="tips">
                <li>{t('כל המבחנים (כולל SAT/GMAT)', 'All exams (incl. SAT/GMAT)')}</li>
                <li>{t('בלי פרסומות', 'No ads')}</li>
                <li>{t('החלפת מבחן חופשית', 'Free exam switching')}</li>
                {interval === 'lifetime' && <li>{t('תשלום חד-פעמי — גישה קבועה', 'One payment — permanent access')}</li>}
              </ul>
              {(() => {
                const url = skuCheckout(proSku);
                return url ? (
                  <a className="btn mt" href={url} target="_blank" rel="noopener noreferrer">
                    {t('לרכישת Pro ←', 'Get Pro →')}
                  </a>
                ) : (
                  <p className="chip mt">{t('הרכישה תיפתח בקרוב', 'Purchasing opens soon')}</p>
                );
              })()}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>{t('מנוי זמני (לקראת מבחן)', 'Temporary pass (exam window)')}</h3>
            <p className="muted small">
              {t(
                `גישה ל-${exam.nameShort} ל-90 יום בלי חידוש אוטומטי — ${skuPrice(passOnce)}. מתאים למי שמתכונן לתאריך ספציפי.`,
                `${exam.nameShort} access for 90 days, no auto-renew — ${skuPrice(passOnce)}. Best when you have a fixed test date.`,
              )}
            </p>
            {skuCheckout(passOnce, exam.id) ? (
              <a className="btn" href={skuCheckout(passOnce, exam.id)} target="_blank" rel="noopener noreferrer">
                {t('לרכישת מנוי חד-פעמי ←', 'Buy one-time pass →')}
              </a>
            ) : (
              <p className="chip">{t('הרכישה תיפתח בקרוב', 'Purchasing opens soon')}</p>
            )}
            {otherExamPass && (
              <p className="small muted mt" style={{ marginBottom: 0 }}>
                {t(`יש לכם מנוי פעיל ל${otherExamPass.nameShort}.`, `You have an active ${otherExamPass.nameShort} pass.`)}{' '}
                <Link to="/start">{t('להחלפת מבחן', 'Switch exam')}</Link>
              </p>
            )}
          </div>
        </section>
      )}

      {tab === 'energy' && (
        <section className="stack">
          <p className="muted">
            {t(
              'חבילות אנרגיה למסלול החינמי — בלי התחייבות למנוי. אנרגיה לא נגבית ב-Plus / Pro / ארגון.',
              'Energy packs for the free plan — no subscription required. Plus / Pro / Org never spend energy.',
            )}
          </p>
          <div className="grid grid-3">
            {energySkus.map((sku) => (
              <div key={sku.id} className="card pricing-card">
                <h3 style={{ margin: 0 }}>+{sku.energy} {t('אנרגיה', 'energy')}</h3>
                <p className="chip primary">{skuPrice(sku)}</p>
                {skuCheckout(sku) ? (
                  <a className="btn mt" href={skuCheckout(sku)} target="_blank" rel="noopener noreferrer">
                    {t('לרכישה ←', 'Buy →')}
                  </a>
                ) : (
                  <p className="chip mt">{t('בקרוב', 'Soon')}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'org' && (
        <section className="stack">
          <p className="muted">
            {t(
              'בתי ספר, מכוני הכנה ו-HR: מושבים שנתיים, כל המבחנים, בלי פרסומות. קוד הזמנה לחברים.',
              'Schools, prep centers and HR: annual seats, all exams, no ads. Invite code for members.',
            )}
          </p>
          <div className="grid grid-3">
            {orgSkus.map((sku) => (
              <SkuCard
                key={sku.id}
                sku={sku}
                title={t(`צוות ${sku.seats}`, `Team ${sku.seats}`)}
                highlighted={sku.seats === 25}
                cta={t(`${sku.seats} מושבים ←`, `${sku.seats} seats →`)}
              />
            ))}
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>{t('יותר מ-50 מושבים / חשבונית?', '50+ seats / invoice?')}</h3>
            <p className="muted small">{t('נחזור עם הצעת מחיר מותאמת.', "We'll send a custom quote.")}</p>
            <a className="btn" href={contact}>{t('דברו איתנו ←', 'Contact us →')}</a>
          </div>
          <form className="card" onSubmit={(e) => void redeemOrg(e)}>
            <label htmlFor="orgCode">{t('קוד הזמנה לארגון', 'Organization invite code')}</label>
            <input
              id="orgCode"
              dir="ltr"
              value={orgCode}
              onChange={(e) => setOrgCode(e.target.value)}
              placeholder="A1B2C3D4"
            />
            <button className="btn mt" type="submit" disabled={busy || orgCode.trim().length < 4}>
              {busy ? '…' : t('הצטרפות', 'Join')}
            </button>
          </form>
        </section>
      )}

      <form className="card" onSubmit={(e) => void activate(e)}>
        <label htmlFor="license">
          {t('כבר רכשתם? הדביקו את קוד ההפעלה מהמייל', 'Already bought? Paste the key from your email')}
        </label>
        <input
          id="license"
          type="text"
          dir="ltr"
          autoComplete="off"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
        />
        <button className="btn mt" type="submit" disabled={busy || key.trim().length < 16}>
          {busy ? t('בודק…', 'Checking…') : t('הפעלה', 'Activate')}
        </button>
        {msg && <p className={`chip mt ${msg.ok ? 'good' : 'bad'}`}>{msg.text}</p>}
      </form>
    </div>
  );
}
