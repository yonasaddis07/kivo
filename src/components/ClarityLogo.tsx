import React from 'react';

interface ClarityLogoProps {
  size?: number | string;
  className?: string;
  variant?: 'solid' | 'gradient' | 'glass';
}

export const ClarityLogo: React.FC<ClarityLogoProps> = ({
  size = 32,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
    >
      <defs>
        {/* Background Gradients */}
        <linearGradient id="clarityBgGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="50%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>

        <linearGradient id="clarityPrismGrad" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#f5f3ff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id="claritySparkGrad" x1="50" y1="35" x2="85" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>

        {/* Glow Filters */}
        <filter id="clarityGlow" x="-20%" y="-20%" width="140%" height="140%" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Squircle App Icon Container */}
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="28"
        fill="url(#clarityBgGrad)"
      />

      {/* Subtle Inner Bevel Highlight */}
      <rect
        x="4.5"
        y="4.5"
        width="111"
        height="111"
        rx="27.5"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />

      {/* Stylized Faceted 'C' (Clarity Aperture) */}
      <path
        d="M68 28
           C50 28 35 41 35 60
           C35 79 50 92 68 92
           C75 92 82 89 87 84
           L78 75
           C75 78 71 80 67 80
           C55 80 47 71 47 60
           C47 49 55 40 67 40
           C71 40 75 42 78 45
           L87 36
           C82 31 75 28 68 28 Z"
        fill="url(#clarityPrismGrad)"
        fillOpacity="0.92"
      />

      {/* Dynamic Precision Checkmark / Diamond Focus Spark */}
      <path
        d="M52 59
           L63 70
           L88 42
           L82 38
           L63 60
           L56 53
           Z"
        fill="url(#claritySparkGrad)"
        filter="url(#clarityGlow)"
      />

      {/* Central Diamond Node */}
      <polygon
        points="63,65 67,69 63,73 59,69"
        fill="#ffffff"
      />
    </svg>
  );
};

export default ClarityLogo;
