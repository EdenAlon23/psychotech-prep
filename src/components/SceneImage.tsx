interface Props {
  src: string;
  alt: string;
  className?: string;
  overlay?: 'navy' | 'gold' | 'none';
}

/** Full-bleed photographic / illustrated scenes with luxury overlays. */
export default function SceneImage({ src, alt, className = '', overlay = 'navy' }: Props) {
  return (
    <div className={`scene-image scene-${overlay} ${className}`}>
      <img src={src} alt={alt} loading="lazy" decoding="async" />
      {overlay !== 'none' && <span className="scene-veil" aria-hidden />}
    </div>
  );
}
