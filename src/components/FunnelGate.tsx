import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { refreshCloudSession } from '../services/cloud';
import { funnelPath, resolveFunnel, type FunnelStep } from '../services/funnel';

interface Props {
  children: ReactNode;
  /** Minimum step required to render children. Default: ready (login+exam+plan). */
  require?: FunnelStep;
}

const RANK: Record<FunnelStep, number> = {
  login: 0,
  exam: 1,
  plan: 2,
  ready: 3,
};

/**
 * Soft route guard. Never blocks on the network — renders from local state
 * immediately, then re-checks after a cloud session refresh (with timeout).
 */
export default function FunnelGate({ children, require = 'ready' }: Props) {
  const loc = useLocation();
  const [step, setStep] = useState<FunnelStep>(() => resolveFunnel());

  useEffect(() => {
    let cancelled = false;
    const apply = () => {
      if (!cancelled) setStep(resolveFunnel());
    };
    const timer = window.setTimeout(apply, 2000);
    void refreshCloudSession()
      .catch(() => null)
      .finally(() => {
        window.clearTimeout(timer);
        apply();
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loc.pathname, loc.search]);

  if (RANK[step] < RANK[require]) {
    return <Navigate to={funnelPath(step, `${loc.pathname}${loc.search}`)} replace />;
  }

  return <>{children}</>;
}
