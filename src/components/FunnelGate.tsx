import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { refreshCloudSession } from '../services/cloud';
import { funnelPath, resolveFunnel, type FunnelStep } from '../services/funnel';

interface Props {
  children: ReactNode;
  require?: FunnelStep;
}

const RANK: Record<FunnelStep, number> = {
  login: 0,
  exam: 1,
  plan: 2,
  ready: 3,
};

export default function FunnelGate({ children, require = 'ready' }: Props) {
  const loc = useLocation();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<FunnelStep>(() => resolveFunnel());

  useEffect(() => {
    let cancelled = false;
    void refreshCloudSession().then(() => {
      if (cancelled) return;
      setStep(resolveFunnel());
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [loc.pathname]);

  if (!ready) {
    return <div className="empty"><span className="spinner" aria-label="..." /></div>;
  }

  if (RANK[step] < RANK[require]) {
    return <Navigate to={funnelPath(step, `${loc.pathname}${loc.search}`)} replace />;
  }

  return <>{children}</>;
}