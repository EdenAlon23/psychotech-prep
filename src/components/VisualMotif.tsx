import type { ReactNode } from 'react';

/**
 * Decorative motifs for exam-prep atmosphere.
 * Mix of SVG motion art and photographic scenes — no external CDN.
 */
export function HeroMotif({
  variant = 'focus',
}: {
  variant?: 'focus' | 'matrix' | 'orbit' | 'gold' | 'seal' | 'desk';
}) {
  if (variant === 'desk') {
    return (
      <div className="visual-motif motif-photo motif-desk" aria-hidden>
        <img src={`${import.meta.env.BASE_URL}imagery/hero-exam-desk.min.jpg`} alt="שולחן הכנה למבחן" />
        <span className="motif-photo-shine" />
      </div>
    );
  }
  if (variant === 'seal') {
    return (
      <div className="visual-motif motif-photo motif-seal float-breathe" aria-hidden>
        <img src={`${import.meta.env.BASE_URL}imagery/gold-standard-seal.min.jpg`} alt="חותם הסטנדרט הזהב" />
      </div>
    );
  }
  if (variant === 'matrix') {
    return (
      <svg className="visual-motif motif-matrix" viewBox="0 0 420 320" aria-hidden fill="none">
        <defs>
          <linearGradient id="gm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e9d3a1" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#b8975a" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={40 + c * 110}
              y={30 + r * 90}
              width={88}
              height={72}
              rx={14}
              stroke="url(#gm)"
              strokeWidth={1.5}
              fill="rgba(255,255,255,0.04)"
              className={`motif-cell cell-${r}${c}`}
            />
          )),
        )}
        <circle cx="314" cy="246" r={18} stroke="#e9d3a1" strokeDasharray="4 4" className="motif-spin" />
        <text x="314" y="252" textAnchor="middle" fill="#e9d3a1" fontSize="20" fontWeight="700">?</text>
      </svg>
    );
  }
  if (variant === 'orbit') {
    return (
      <svg className="visual-motif motif-orbit" viewBox="0 0 400 400" aria-hidden fill="none">
        <circle cx="200" cy="200" r="70" stroke="rgba(233,211,161,.45)" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="120" stroke="rgba(233,211,161,.28)" strokeWidth="1" className="motif-spin-slow" />
        <circle cx="200" cy="200" r="160" stroke="rgba(184,151,90,.18)" strokeWidth="1" strokeDasharray="6 10" className="motif-spin-rev" />
        <circle cx="200" cy="80" r="8" fill="#e9d3a1" className="motif-pulse" />
        <circle cx="320" cy="200" r="6" fill="#c9a663" />
        <circle cx="200" cy="200" r="22" fill="rgba(233,211,161,.15)" stroke="#e9d3a1" />
        <path d="M188 200h24M200 188v24" stroke="#e9d3a1" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 'gold') {
    return (
      <svg className="visual-motif motif-gold" viewBox="0 0 360 280" aria-hidden fill="none">
        <path
          d="M180 28c42 48 96 78 96 132 0 48-40 84-96 84s-96-36-96-84c0-54 54-84 96-132Z"
          fill="url(#flame)"
          opacity="0.85"
          className="motif-pulse"
        />
        <defs>
          <linearGradient id="flame" x1="180" y1="28" x2="180" y2="244">
            <stop offset="0%" stopColor="#f5e6c4" />
            <stop offset="55%" stopColor="#c9a663" />
            <stop offset="100%" stopColor="#876628" />
          </linearGradient>
        </defs>
        <circle cx="180" cy="150" r="36" fill="rgba(20,32,74,.35)" stroke="#f5e6c4" strokeWidth="1.5" />
        <text x="180" y="158" textAnchor="middle" fill="#f5e6c4" fontSize="28" fontFamily="Georgia, serif">✦</text>
      </svg>
    );
  }
  return (
    <svg className="visual-motif motif-focus" viewBox="0 0 440 300" aria-hidden fill="none">
      <rect x="36" y="40" width="280" height="180" rx="18" fill="rgba(255,255,255,.06)" stroke="rgba(233,211,161,.35)" />
      <rect x="56" y="68" width="160" height="10" rx="5" fill="rgba(233,211,161,.55)" className="motif-bar" />
      <rect x="56" y="92" width="210" height="10" rx="5" fill="rgba(233,211,161,.35)" />
      <rect x="56" y="116" width="120" height="10" rx="5" fill="rgba(233,211,161,.45)" />
      <rect x="56" y="152" width="88" height="40" rx="10" fill="rgba(233,211,161,.2)" stroke="#e9d3a1" />
      <rect x="156" y="152" width="88" height="40" rx="10" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.25)" />
      <g className="motif-float">
        <circle cx="360" cy="90" r="48" fill="rgba(184,151,90,.2)" stroke="#e9d3a1" />
        <text x="360" y="98" textAnchor="middle" fill="#e9d3a1" fontSize="22" fontWeight="700">↑</text>
      </g>
      <path d="M340 200c20-30 50-40 70-20" stroke="#c9a663" strokeWidth="2" strokeLinecap="round" className="motif-draw" />
    </svg>
  );
}

export function Atmosphere({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`atmosphere ${className}`}>
      <span className="atmosphere-mesh" aria-hidden />
      <span className="atmosphere-grain" aria-hidden />
      <span className="atmosphere-foil" aria-hidden />
      {children}
    </div>
  );
}
