import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, NavLink, Route, Routes, Link, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import AccountMenu from './components/AccountMenu';
import Analytics from './components/Analytics';
import CookieBanner from './components/CookieBanner';
import { DEVELOPER } from './components/DeveloperCard';
import AdSlot from './components/AdSlot';
import ExamSwitcher from './components/ExamSwitcher';
import FunnelGate from './components/FunnelGate';
import MobileNav from './components/MobileNav';
import PremiumGate from './components/PremiumGate';
import StickyUpgradeBar from './components/StickyUpgradeBar';
import { Atmosphere } from './components/VisualMotif';
import { refreshCloudSession } from './services/cloud';
import { initAnalyticsIfAllowed } from './services/consent';
import { paywallEnabled } from './services/entitlements';
import { refreshLicense } from './services/license';
import { applyDocumentLang, useT, type Lang } from './i18n';

const PracticePage = lazy(() => import('./pages/PracticePage'));
const SimulationsPage = lazy(() => import('./pages/SimulationsPage'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const MistakesPage = lazy(() => import('./pages/MistakesPage'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const PersonalityPage = lazy(() => import('./pages/PersonalityPage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));
const VocabPage = lazy(() => import('./pages/VocabPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const UpgradePage = lazy(() => import('./pages/UpgradePage'));
const StartPage = lazy(() => import('./pages/StartPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const ExamPage = lazy(() => import('./pages/ExamPage'));
const ExamsIndexPage = lazy(() => import('./pages/ExamPage').then((m) => ({ default: m.ExamsIndexPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageTransition({ children }: { children: ReactNode }) {
  const loc = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [loc.pathname]);
  return <div key={loc.pathname} className="page-enter">{children}</div>;
}

const NAV: { to: string; he: string; en: string; end?: boolean; heOnly?: boolean }[] = [
  { to: '/app', he: 'בית', en: 'Home', end: true },
  { to: '/simulations', he: 'סימולציות', en: 'Practice tests' },
  { to: '/practice', he: 'תרגול', en: 'Practice' },
  { to: '/vocab', he: 'אוצר מילים', en: '', heOnly: true },
  { to: '/analytics', he: 'ניתוח', en: 'Analytics' },
  { to: '/mistakes', he: 'טעויות', en: 'Mistakes' },
  { to: '/interview', he: 'ראיון', en: '', heOnly: true },
  { to: '/personality', he: 'אישיות', en: '', heOnly: true },
  { to: '/guide', he: 'מדריך', en: '', heOnly: true },
  { to: '/exams', he: 'מבחנים', en: 'Exams' },
  { to: '/account', he: 'חשבון', en: 'Account' },
];

const navFor = (lang: Lang) => NAV.filter((n) => lang === 'he' || !n.heOnly);

function AppChrome({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const { t, lang } = useT();
  const isLanding = loc.pathname === '/';
  const isLegal = loc.pathname === '/privacy' || loc.pathname === '/terms';

  return (
    <Atmosphere>
      <header className={`app-header${isLanding || isLegal ? ' is-landing' : ''}`}>
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-badge" aria-hidden>✦</span>{' '}
            <span className="brand-name">PsychoTech<b>Prep</b></span>
          </Link>
          {!isLanding && !isLegal && <ExamSwitcher />}
          <nav className="nav desktop-nav" aria-label={t('ניווט ראשי', 'Main navigation')}>
            {isLanding || isLegal ? (
              <>
                <NavLink to="/account?next=/start">{t('התחברות', 'Sign in')}</NavLink>
                <NavLink to="/upgrade" className="nav-plans">{t('מסלולים', 'Plans')}</NavLink>
              </>
            ) : (
              <>
                {navFor(lang).map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end}>{t(n.he, n.en)}</NavLink>
                ))}
                <NavLink to="/upgrade" className="nav-plans">{t('מסלולים', 'Plans')}</NavLink>
                <AccountMenu />
              </>
            )}
          </nav>
          {isLanding || isLegal ? (
            <MobileNav
              items={[
                { to: '/account?next=/start', he: 'התחברות', en: 'Sign in' },
                { to: '/upgrade', he: 'מסלולים', en: 'Plans' },
                { to: '/privacy', he: 'פרטיות', en: 'Privacy' },
                { to: '/terms', he: 'תנאים', en: 'Terms' },
              ]}
              plansLabel={t('מסלולים', 'Plans')}
            />
          ) : (
            <MobileNav items={NAV} plansLabel={t('מסלולים', 'Plans')} />
          )}
        </div>
      </header>
      {!isLanding && !isLegal && <AdSlot placement="banner" />}
      <main className="container">{children}</main>
      {!isLanding && !isLegal && <StickyUpgradeBar />}
      <footer className="footer">
        <p className="footer-brand">
          ✦ PsychoTech<b>Prep</b> — {t('הסטנדרט הזהב להכנה למבחן', 'the gold standard in exam prep')}
        </p>
        {t('נוצר על ידי', 'Created by')}{' '}
        <a href={DEVELOPER.linkedin} target="_blank" rel="noopener noreferrer">
          {t(DEVELOPER.name, DEVELOPER.nameEn)}
        </a>
        {' · '}<Link to="/exams">{t('כל המבחנים', 'All exams')}</Link>
        {' · '}<Link to="/upgrade">{t('מסלולים', 'Plans')}</Link>
        {' · '}<Link to="/privacy">{t('פרטיות', 'Privacy')}</Link>
        {' · '}<Link to="/terms">{t('תנאים', 'Terms')}</Link>
        <br />
        {t(
          'כל השאלות מקוריות ונכתבו/נוצרו לצורכי תרגול. עם חשבון — הנתונים מסונכרנים לענן; בלי חשבון הם נשמרים בדפדפן.',
          'All questions are original and written or generated for practice. With an account, progress syncs to the cloud; otherwise it stays in this browser.',
        )}
      </footer>
      <CookieBanner />
      <Analytics />
    </Atmosphere>
  );
}

export default function App() {
  useEffect(() => { if (paywallEnabled()) void refreshLicense(); }, []);
  useEffect(() => { void refreshCloudSession(); }, []);
  useEffect(() => { initAnalyticsIfAllowed(); }, []);
  const { t, lang } = useT();
  useEffect(() => { applyDocumentLang(lang); }, [lang]);

  return (
    <BrowserRouter>
      <AppChrome>
        <Suspense fallback={<div className="empty"><span className="spinner" aria-label={t('טוען', 'Loading')} /></div>}>
          <PageTransition>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/start" element={<StartPage />} />
              <Route path="/app" element={<FunnelGate require="exam"><HomePage /></FunnelGate>} />
              <Route path="/practice" element={<FunnelGate><PracticePage /></FunnelGate>} />
              <Route path="/simulations" element={<FunnelGate><SimulationsPage /></FunnelGate>} />
              <Route path="/quiz" element={<FunnelGate><QuizPage /></FunnelGate>} />
              <Route path="/results/:id" element={<FunnelGate require="exam"><ResultsPage /></FunnelGate>} />
              <Route path="/analytics" element={<FunnelGate require="exam"><AnalyticsPage /></FunnelGate>} />
              <Route path="/mistakes" element={<FunnelGate><MistakesPage /></FunnelGate>} />
              <Route path="/interview" element={<FunnelGate><PremiumGate feature="interview_coach" title="הכנה לראיון"><InterviewPage /></PremiumGate></FunnelGate>} />
              <Route path="/personality" element={<FunnelGate><PremiumGate feature="personality_analysis" title="שאלון אישיות"><PersonalityPage /></PremiumGate></FunnelGate>} />
              <Route path="/guide" element={<GuidePage />} />
              <Route path="/vocab" element={<FunnelGate><VocabPage /></FunnelGate>} />
              <Route path="/settings" element={<FunnelGate require="login"><SettingsPage /></FunnelGate>} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/upgrade" element={<UpgradePage />} />
              <Route path="/exams" element={<ExamsIndexPage />} />
              <Route path="/exams/:id" element={<ExamPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </PageTransition>
        </Suspense>
      </AppChrome>
    </BrowserRouter>
  );
}
