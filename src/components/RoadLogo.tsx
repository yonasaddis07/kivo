import { useId } from 'react';

export interface RoadLogoProps {
  size?: number | string;
  className?: string;
  variant?: 'solid' | 'gradient' | 'glass';
}

export function KivoLogo({ size = 32, className = '' }: RoadLogoProps) {
  const rawId = useId().replace(/:/g, '');
  const bgId = `kivo-bg-${rawId}`;
  const glowId = `kivo-glow-${rawId}`;
  const borderId = `kivo-border-${rawId}`;
  const markId = `kivo-mark-${rawId}`;
  const sparkId = `kivo-spark-${rawId}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="Kivo"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141b2e" />
          <stop offset="55%" stopColor="#0b1020" />
          <stop offset="100%" stopColor="#060913" />
        </linearGradient>

        <radialGradient id={glowId} cx="46" cy="14" r="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--color-logo-mid, #8b5cf6)" stopOpacity="0.48" />
          <stop offset="60%" stopColor="var(--color-logo-end, #4338ca)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={borderId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="var(--color-logo-start, #c4b5fd)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-logo-end, #4338ca)" stopOpacity="0.45" />
        </linearGradient>

        <linearGradient id={markId} x1="18" y1="16" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="var(--color-logo-start, #e0e7ff)" />
        </linearGradient>

        <linearGradient id={sparkId} x1="30" y1="16" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--color-logo-start, #ddd6fe)" />
          <stop offset="100%" stopColor="var(--color-logo-mid, #8b5cf6)" />
        </linearGradient>
      </defs>

      {/* 2026 Rounded-Square Base */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${glowId})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke={`url(#${borderId})`} strokeWidth="1.25" />

      {/* Minimal Geometric "K" Monogram */}
      {/* Vertical Stem */}
      <rect x="19" y="16" width="7.2" height="32" rx="3.6" fill={`url(#${markId})`} />
      {/* Upper Diagonal Accent Arm */}
      <path
        d="M28.5 31.2L41.8 17.6C43.2 16.2 45.6 16.2 47 17.6C48.4 19 48.4 21.3 47 22.7L36.2 33.7L28.5 31.2Z"
        fill={`url(#${sparkId})`}
      />
      {/* Lower Diagonal Leg */}
      <path
        d="M28.5 32.8L41.8 46.4C43.2 47.8 45.6 47.8 47 46.4C48.4 45 48.4 42.7 47 41.3L35.4 29.4L28.5 32.8Z"
        fill={`url(#${markId})`}
      />
    </svg>
  );
}

export const RoadLogo = KivoLogo;
export const LomiLogo = KivoLogo;
export default KivoLogo;
