import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useT } from '../i18n';

interface NavItem {
  to: string;
  he: string;
  en: string;
  end?: boolean;
  heOnly?: boolean;
}

/** Collapsible drawer for small screens — keeps the header usable on phones. */
export default function MobileNav({
  items,
  plansLabel,
}: {
  items: NavItem[];
  plansLabel: string;
}) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const visible = items.filter((n) => lang === 'he' || !n.heOnly);
  const hasUpgrade = visible.some((n) => n.to === '/upgrade' || n.to.startsWith('/upgrade?'));
  const hasAccount = visible.some((n) => n.to === '/account' || n.to.startsWith('/account?'));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="mobile-nav">
      <button
        type="button"
        className="mobile-nav-toggle btn btn-ghost btn-sm"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? t('סגור', 'Close') : t('תפריט', 'Menu')}
      </button>
      {open && (
        <div id="mobile-nav-panel" className="mobile-nav-panel" role="dialog" aria-label={t('תפריט', 'Menu')}>
          <nav className="mobile-nav-list" onClick={() => setOpen(false)}>
            {visible.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}>{t(n.he, n.en)}</NavLink>
            ))}
            {!hasUpgrade && (
              <NavLink to="/upgrade" className="nav-plans">{plansLabel}</NavLink>
            )}
            {!hasAccount && (
              <NavLink to="/account">{t('חשבון', 'Account')}</NavLink>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}

export type { NavItem };
