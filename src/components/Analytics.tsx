import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { useEffect, useState } from 'react';
import { analyticsAllowed } from '../services/consent';

/** Loads Vercel Analytics only after the user accepts analytics cookies. */
export default function Analytics() {
  const [on, setOn] = useState(() => analyticsAllowed());

  useEffect(() => {
    const sync = () => setOn(analyticsAllowed());
    window.addEventListener('pp:consent', sync);
    return () => window.removeEventListener('pp:consent', sync);
  }, []);

  if (!on) return null;
  return <VercelAnalytics />;
}
