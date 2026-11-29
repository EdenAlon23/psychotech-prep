import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// base './' = relative asset paths, so the same build works on GitHub Pages
// (served under /psychotech-prep/) and on Vercel (served at /).
// Freemium paywall defaults to ON so energy / ads / upgrade CTAs ship visibly.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Freemium ships ON. Old VITE_PAYWALL=off on hosts is ignored unless emergency unlock:
  // VITE_PAYWALL_FORCE_OFF=1
  const forceOff =
    (env.VITE_PAYWALL_FORCE_OFF || process.env.VITE_PAYWALL_FORCE_OFF) === '1';
  const paywall = forceOff ? 'off' : 'on';
  return {
    base: './',
    plugins: [react()],
    define: {
      'import.meta.env.VITE_PAYWALL': JSON.stringify(paywall),
    },
  };
});
